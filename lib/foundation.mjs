import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {toAxis} from './time.mjs';

// Both readers use the production projection, including yearRef resolutions,
// editorial distinctions between an office and a reign, and the biography book.
const unique=values=>[...new Set(values.filter(Boolean))];
const names=value=>value.split(/[（）/]/).map(s=>s.trim()).filter(Boolean);
const year=value=>value==null?null:typeof value==='object'?toAxis(value):value;
const digest=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');

export function buildFoundation(entries,projections){
  const inputs={},books={},people={},sources={},places={};
  function read(file){
    const text=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    inputs[file]=digest(text);
    return JSON.parse(text.replace(/^\uFEFF/,''));
  }
  const shared=name=>read('data/shared/'+name+'.json');
  const localPeople=shared('people/identities');
  const polities=shared('polities/identities');
  const gaps=shared('polities/interruptions');
  const events=shared('events/events');
  const locations=shared('places/locations');
  const modern=shared('places/medieval-modern');
  const historical=shared('sources/historical-sources');
  const medieval=shared('sources/medieval-references');
  const gazetteer=shared('places/gazetteer');
  const towns=shared('places/medieval-places');
  const {sites,early}=shared('places/event-sites');
  const aliases=new Map(),matched=new Set();
  for(const {id,refs} of events.groups){
    assert(refs.length>=2&&refs.includes(id),id);
    for(const ref of refs){
      assert(!aliases.has(ref),'重复事件地址 '+ref);
      aliases.set(ref,id);
    }
  }
  const addPlace=(id,row)=>{
    assert(id&&!Object.hasOwn(places,id)&&row.name&&row.modern&&row.xy?.length===2&&row.xy.every(Number.isFinite),'地名编号或坐标错误 '+id);
    places[id]=row;
  };
  for(const row of gazetteer)addPlace(row.id,row);
  for(const [key,row] of Object.entries(towns))addPlace(row.id,{...row,key});
  for(const [id,row] of Object.entries(early))addPlace(id,row);
  const allSources=new Map(),commonYears=new Map();
  for(const {id:book,file,atlas,supplements} of entries){
    for(const path of [file,...supplements.map(s=>s.file)]){
      inputs[path]??=digest(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
    }
    const data=projections.get(book);
    const refs=new Map();
    for(const {id,title,url} of [...atlas.sources,...supplements.flatMap(s=>s.records.sources.map(r=>r.record))]){
      assert(title&&url?.startsWith('https://'),book+'/'+id);
      assert(!allSources.has(id)||allSources.get(id)===url,'同号史源地址不一致 '+id);
      allSources.set(id,url);
      if(!refs.has(id))refs.set(id,{id,title,url});
    }
    const sourceIds=row=>{
      const ids=unique([...(row.sourceIds||[]),...(row.sources||[]).map(r=>r.id),row.sourceId]);
      for(const id of ids)assert(refs.has(id),book+' 史源缺失 '+id);
      return ids;
    };
    const local=new Set(data.people.map(p=>p.id));
    for(const p of data.people){
      const [name,...extra]=names(p.name);
      const person=people[p.id]??={name,aliases:[],records:[]};
      assert.equal(person.name,name,'同号异人 '+p.id);
      person.aliases=unique([...person.aliases,...extra,...(p.aliases||[]),...(localPeople.aliases[p.id]||[])]);
      person.records.push({book,role:p.role,summary:p.summary,sourceIds:sourceIds(p)});
    }
    for(const [key,value] of refs){
      const row=sources[key]??={url:value.url,titles:{}};
      row.titles[book]=value.title;
    }
    const states=data.states.map(s=>({
      id:s.id,uid:polities[book+'/'+s.id]||s.id,name:s.name,start:s.start,end:s.end,
      interruptions:s.interruptions.map(({sources,...gap})=>sources?{...gap,sourceIds:sourceIds({sources})}:gap)
    }));
    const originals=new Map((atlas.rulers||[]).map(r=>[r.id,r]));
    const rulers=data.tenures.map(r=>({
      id:r.id,name:r.name,stateId:r.polityId||r.stateId,personId:r.personId??localPeople.tenures[book+'/'+r.id],start:r.start,end:r.end,
      accession:r.chronology?.accession??undefined,approx:r.approx,
      contextual:r.polityAssociation==='contextual'||undefined,
      sourceIds:unique([...sourceIds(originals.get(r.id)||r),...sourceIds(originals.get(r.id)?.chronology||{})])
    }));
    const records=data.events.map(e=>{
      const key=book+'/'+e.id,site=sites[key];
      const scope=book==='zhou'?(e.year>=770?'west':e.year>=476?'spring':'war'):book;
      const address=scope+'/'+e.id,uid=aliases.get(address)||address;
      assert(Number.isSafeInteger(e.year)&&(!commonYears.has(uid)||commonYears.get(uid)===e.year),'同一事件纪年冲突 '+key);
      commonYears.set(uid,e.year);
      if(site){assert(places[site],'事件地点不存在 '+key);matched.add(key)}
      const participants=unique(e.participants.map(p=>p.id));
      assert(participants.every(id=>local.has(id)),key+' 人物未知');
      return {id:e.id,uid,year:e.year,name:e.name,kind:e.kind,approx:e.approx,sourceIds:sourceIds(e),
        participants,site,story:book==='zhou'?[e.narrative.process,e.narrative.impact]:undefined};
    });
    const activity=(a,biography=false)=>{
      const entry=a.eventId&&records.find(e=>e.id===a.eventId);
      assert(local.has(a.personId)&&(!(a.eventId||a.yearFromEvent)||entry),a.id+' 人物或史事不存在');
      if(entry&&a.year!=null)assert.equal(year(a.year),entry.year,a.id+' 履历年代与所引史事不一致');
      const ids=sourceIds(a);
      assert(ids.length,'履历缺出处 '+a.id);
      return {id:a.id,person:a.personId,sequence:a.sequence,kind:a.kind,label:a.label,text:a.text,
        year:year(a.year),approx:!!a.approx,entry:a.eventId,polity:a.polityId||a.stateId,sourceIds:ids,
        reference:a.yearFromEvent?{title:entry.name,year:entry.year}:undefined,biography:biography||undefined};
    };
    books[book]={periods:book==='zhou'?atlas.periods.map(({id,start,end,polityIds})=>({id,start,end,polityIds})):undefined,start:data.timeline.start,last:data.timeline.end,states,rulers,events:records,
      activities:data.activities.map(a=>activity(a)),
      stages:data.people.flatMap(p=>(p.stageActivities||[]).map(a=>activity(a,true)))};
  }
  // A dossier can contain different narratives of the same episode. Only
  // explicitly matched chapters share a date, never equal sequence numbers alone.
  const stages=new Map(Object.entries(books).flatMap(([book,b])=>b.stages.map(s=>[book+'/'+s.id,s])));
  for(const [first,second] of localPeople.parallelStages){
    const a=stages.get(first),b=stages.get(second);
    assert(a&&b&&a!==b&&a.person===b.person,first+' 与 '+second+' 人物不一致');
    assert(a.year===b.year&&a.approx===b.approx,first+' 与 '+second+' 跨卷纪年不一致');
    assert(!a.episode&&!b.episode,first+' 重复归组');
    a.episode=b.episode=first;
  }
  for(const [key,id] of Object.entries(localPeople.tenures)){
    const [book,tenure]=key.split('/');
    const row=books[book]?.rulers.find(r=>r.id===tenure);
    assert(row&&row.personId===id&&localPeople.people[id],key+' 任期与补充人物不一致');
  }
  for(const gap of gaps){
    const s=books[gap.book]?.states.find(r=>r.id===gap.id);
    const [period]=s?.interruptions||[];
    assert(period&&period.start===-gap.lost&&period.end===2-gap.restored,gap.id+' 中断期与年表不一致');
    assert(gap.sourceIds.length&&gap.sourceIds.every(id=>sources[id]?.titles[gap.book]),gap.id+' 中断期史源');
  }
  assert.equal(matched.size,Object.keys(sites).length,'事件与地名对照存在失效编号');
  for(const id of Object.keys(localPeople.aliases))assert(people[id],'异名缺少人物 '+id);
  for(const id of Object.keys(localPeople.people))assert(!people[id],'补充人物已进入正编 '+id);
  return {schema:1,axis:'bce-axis',inputs,books,people,sources,places,
    extensions:{polities,gaps,events,people:localPeople.people,locations,modern,historical,medieval}};
}

// A small search projection for the timeline. The full data file is a build
// interface and is never requested by the browser.
export function foundationSearch(core){
  const aliases=Object.fromEntries(Object.entries(core.people).filter(([,p])=>p.aliases.length).map(([id,p])=>[id,p.aliases]));
  const events={},tenures={};
  for(const [book,view] of Object.entries(core.books)){
    for(const r of view.rulers){
      const person=core.extensions.people[r.personId];
      if(person)tenures[book+'/'+r.id]=unique([person.name,...person.aliases]);
    }
  }
  for(const book of Object.values(core.books))for(const e of book.events){
    if(!e.site)continue;
    const p=core.places[e.site];
    events[e.id]=unique([p.name,p.modern,...(p.aliases||[])]);
  }
  return {aliases,events,tenures};
}
