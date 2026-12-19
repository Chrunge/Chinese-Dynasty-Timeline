import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {foundationSearch} from '../lib/foundation.mjs';

const read=file=>readFileSync(file,'utf8');
const core=JSON.parse(read('dist/history-core.json'));
const {books,people,places,sources}=core;

test('共享主库保留各卷纪年与角色，重号政权按身份区分',()=>{
  const lookup=(book,id)=>books[book].states.find(s=>s.id===id).uid;
  assert.equal(Object.keys(books).length,11);
  assert.notEqual(lookup('wei-jin-nan-bei','later-liang'),lookup('five-dynasties','later-liang'));
  assert.notEqual(lookup('qing','wu-zhou'),lookup('sui-tang','wu-zhou'));
  const rulers=books['three-kingdoms'].rulers.filter(r=>r.stateId==='eastern-han');
  assert.deepEqual(rulers.filter(r=>!r.contextual).map(r=>r.id),['qh-tenure-han-xiandi']);
  assert.equal(books.zhou.rulers.find(r=>r.id==='jin-r24').accession,573);
  for(const book of Object.values(books)){
    for(const e of book.events){
      assert(Number.isSafeInteger(e.year));
      if(e.site)assert(places[e.site]);
      assert(e.sourceIds.length&&e.sourceIds.every(id=>sources[id]));
      assert(e.participants.every(id=>people[id]));
    }
  }
});
test('同一年先后有两个国号时保留交接年，整年中断时段分别记载',()=>{
  for(const [book,id,start,end] of [['sui-tang','tang',691,704],['wei-jin-nan-bei','western-qin',401,408]]){
    const state=books[book].states.find(p=>p.id===id);
    const [gap]=state.interruptions;
    assert.deepEqual([1-gap.start,1-gap.end],[start,end]);
    assert(gap.sourceIds.every(id=>sources[id]?.titles[book]));
  }
});
test('传记章节与普通履历分别标识，跨年错链没有回流',()=>{
  const b=books.zhou;
  const event=(id,n)=>b.stages.find(r=>r.person===id&&r.sequence===n).entry;
  assert.equal(event('person-042',3),undefined);
  assert.equal(event('person-099',1),undefined);
  assert.equal(event('person-051',3),'e63');
  assert.equal(event('person-051',4),undefined);
  assert.equal(event('person-053',3),'e85');
  assert.equal(event('person-053',4),'e90');
  assert.equal(b.activities.find(a=>a.person==='person-099'&&a.sequence===1).reference.year,551);
  for(const book of Object.values(books))for(const s of book.stages){
    if(s.reference&&s.year!=null)assert.equal(s.reference.year,s.year,s.label);
  }
});
test('跨卷同一史事共用纪年，卷外史事不能挤在本卷起止年',()=>{
  const linked=Object.values(books).flatMap(b=>b.stages).filter(s=>s.episode);
  assert.equal(new Set(linked.map(s=>s.episode)).size,28);
  const years=(book,id)=>books[book].stages.filter(s=>s.person===id).map(s=>s.year);
  assert.deepEqual(years('zhou','person-043'),[247,237,221,210,208]);
  assert.deepEqual(years('xia-shang','person-001').slice(1),[1042,1038,1035]);
  assert.equal(years('zhou','person-003')[0],1056);
  assert.equal(years('zhou','person-042')[0],260);
  assert.equal(years('qin-han','person-042')[0],257);
});
test('两站共用人物别名和事件地名，时间线可按现代城市检索',()=>{
  const shared=foundationSearch(core);
  const ctx={ZhouHistoryIndex:shared};
  runInNewContext(read('src/core/search.js'),ctx);
  const load=topic=>{
    const env={window:{}};
    runInNewContext(read('dist/data'+topic+'.js'),env);
    return ctx.Zhou.createSearch(env.window.ZHOU_DATA);
  };
  assert(shared.aliases['tk-person-zhuge-liang'].includes('孔明'));
  assert(shared.events.e0.includes('新乡'));
  assert(shared.events.e0.includes('牧野'));
  assert.equal(books.zhou.rulers.find(r=>r.id==='jin-r18').personId,'map-chonger');
  assert(load('').index.some(e=>e.key==='ruler:jin-r18'&&e.aliases.includes('公子重耳')));
  assert.equal(books.zhou.events.filter(e=>e.id==='e104')[0].uid,books['qin-han'].events.find(e=>e.id==='qh-event-07-unification').uid);
  assert(load('').index.some(e=>e.key==='event:e0'&&e.aliases.includes('新乡')));
});
