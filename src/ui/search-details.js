function resultMeta(entry){const states=entry.states.map(id=>byId(id).name).join('、');return [states,entry.undated?'在位起讫待考':entry.type==='ruler'?range(entry.year,entry.until,entry.data.approx):entry.type==='event'?range(entry.year,entry.until??entry.year,entry.data.approx):entry.type==='person'?entry.data.role:'国家世系与事件'].filter(Boolean).join(' · ');}
function searchExcerpt(text){const value=readerText(text),offsets=[];let normalized='';for(let i=0;i<value.length;){const char=String.fromCodePoint(value.codePointAt(i)),part=normalizeSearch(char);normalized+=part;for(let k=0;k<part.length;k++)offsets.push(i);i+=char.length;}const at=normalized.indexOf(normalizeSearch(appState.search.query)),start=Math.max(0,(offsets[at]||0)-35),stop=Math.min(value.length,start+140);return (start?'…':'')+value.slice(start,stop)+(stop<value.length?'…':'');}
function renderSearchResults(){
 const panel=$('#searchPanel');panel.hidden=!appState.search.query;if(!appState.search.query){$('#searchResults').innerHTML='';$('#searchCount').textContent='';return;}
 const hits=searchMatches(),labels={country:'国家',ruler:'君主',person:'人物',event:'事件'};$('#searchCount').textContent='找到 '+hits.length+' 项'+(appState.search.searchScope==='selected'?' · 当前国家':' · 全站');
 if(!hits.length){$('#searchResults').innerHTML='<p class="searchEmpty">没有匹配结果。可检查名称、改用简短关键词，或将范围切换到“全站资料”。</p>';return;}
 const firstType=hits[0].entry.type,types=[firstType,...['country','ruler','person','event'].filter(t=>t!==firstType)];
 $('#searchResults').innerHTML=types.map(type=>{const group=hits.filter(h=>h.entry.type===type);if(!group.length)return '';return '<section class="searchGroup"><h4>'+labels[type]+' <span>'+group.length+'</span></h4>'+group.slice(0,appState.search.searchLimit).map(h=>'<button class="searchResult '+(appState.search.searchTarget===h.entry.key?'chosenResult':'')+'" data-action="searchHit" data-id="'+escapeHTML(h.entry.key)+'"><strong>'+escapeHTML(h.entry.title)+'</strong><small>'+escapeHTML(resultMeta(h.entry))+'</small><span class="matchReason '+(h.score===15?'contextReason':'')+'">'+h.reason+'</span>'+(h.score===15?'<p>'+escapeHTML(searchExcerpt(h.entry.description))+'</p>':'')+'</button>').join('')+(group.length>appState.search.searchLimit?'<p class="searchMoreNote">还有'+(group.length-appState.search.searchLimit)+'项</p>':'')+'</section>';}).join('')+(hits.some(h=>hits.filter(v=>v.entry.type===h.entry.type).length>appState.search.searchLimit)?'<button data-action="moreSearch">显示更多结果</button>':'');
}
function updateSearch(text){appState.search.query=text.trim();appState.search.searchLimit=6;appState.search.searchTarget=null;appState.session.activeEventId=null;render();}
function scrollToSearchState(id){const layout=appState.session.rowLayouts.get(id);if(!layout||layout.pinned)return;const pinnedRows=(appState.session.visibleRows||[]).filter(r=>r.pinned),pinHeight=pinnedRows.reduce((n,r)=>n+(appState.session.rowLayouts.get(r.members[0].id)?.height||0),0);vp.scrollTop=Math.max(0,layout.offset-pinHeight);}
function personButton(value,label){const entry=searchIndex.find(e=>e.key===normalizeDetailKey('person:'+value));label??=entry?.data.name||value;return entry?'<button class="personLink" data-action="person" data-id="'+escapeHTML(entry.data.id)+'">'+escapeHTML(label)+'</button>':escapeHTML(label);}
function showSearchPerson(entry){showPerson(entry.data.id);}
function biographyChapters(chapters){
 const cards=chapters.map(ch=>{
  const year=ch.year&&typeof ch.year==='object'?Zhou.Time.encode(ch.year):ch.year;
  const local=(!ch.polityDatasetId||ch.polityDatasetId===(D.datasetId||D.timeline?.topic))&&byId(ch.polityId);
  const canLocate=local&&Zhou.Time.isYear(year)&&year<=timelineBounds.start&&year>=timelineBounds.end;
  const polity=local?.name||Zhou.Branding.topicName(D.catalog?.find(t=>t.id===ch.polityDatasetId));
  const date=Zhou.Time.isYear(year)?(ch.approx?'约 ':'')+fmt(year):'年份未详';
  const action=canLocate?' data-action="bioChapter" data-id="'+year+':'+escapeHTML(ch.polityId)+':'+ch.chapterNo+'" data-year="'+year+'" data-polity-id="'+escapeHTML(ch.polityId)+'"':'';
  return '<article class="bioChapterCard'+(canLocate?'':' narrativeOnly')+'"'+action+' data-chapter-no="'+ch.chapterNo+'">'+
   '<div class="bioChapterHead"><span class="bioChapterYear">'+date+'</span>'+escapeHTML(polity)+
   (canLocate?'<button type="button" class="bioChapterHint" aria-label="定位到'+date+'">定位 ↗</button>':'')+'</div>'+
   '<h5 class="bioChapterTitle">'+escapeHTML(ch.title)+'</h5>'+prose(ch.summary,'bioChapterSummary')+'</article>';
 }).join('');
 return cards?'<section class="detailSection bioChapterSection"><h4>生平纪事</h4><div class="bioChapterFlow">'+cards+'</div></section>':'';
}
function renderBiographyReader(p,entry,events){
 const bp=p.biographyPlan||{};
 const header='<div class="bioHeraldry"><h3 class="detailTitle bioName">'+escapeHTML(p.name)+'</h3>'+
  prose([p.role,bp.lifespan].filter(Boolean).join(' · '),'bioRole')+prose(p.origin,'notice')+'</div>'+prose(p.summary,'readerLead');
 const monarchs=(p.servedMonarchs||[]).map(m=>{
  const label={service:'出仕',diplomacy:'交涉'}[m.kind]||'';
  return '<button type="button" class="monarchBadge" data-action="focusRuler" data-id="'+escapeHTML(m.tenureId)+'" title="'+escapeHTML(readerText(m.description||m.monarchName))+'">'+
   (label?'<span class="monarchKind">'+label+'</span> ':'')+escapeHTML(m.monarchName)+'</button>';
 }).join('');
 const countries=entry.states.map(id=>byId(id)?'<button data-action="state" data-id="'+id+'">'+escapeHTML(byId(id).name)+'</button>':'').join('');
 const roles=events.flatMap(e=>(e.participants||[]).filter(v=>v.id===p.id&&v.relation).map(v=>prose(e.name+' · '+v.relation))).join('');
 const journey=(p.journey||[]).filter(j=>!bp.chapters?.some(c=>c.summary===j.text)).map(j=>{
  const state=byId(j.state);
  const date=Zhou.Time.isYear(j.year)?(j.approx?'约 ':'')+fmt(j.year):'年份未详';
  return '<li><span class="journeyDate">'+date+'</span><h5>'+escapeHTML(j.label)+'</h5><span class="journeyKind">'+escapeHTML([j.kind,state?.name].filter(Boolean).join(' · '))+'</span>'+
   prose(j.text)+'<div class="related">'+(state?'<button data-action="state" data-id="'+j.state+'">查看'+escapeHTML(state.name)+'</button>':'')+(j.event?'<button data-action="event" data-id="'+j.event+'">相关事件</button>':'')+'</div></li>';
 }).join('');
 const rulers=(p.rulerKeys||[]).map(key=>{
  const r=searchIndex.find(e=>e.key===key);
  return r?'<button class="listitem" data-action="ruler" data-id="'+r.data.id+'">'+escapeHTML(r.title)+'<small>'+escapeHTML(resultMeta(r))+'</small></button>':'';
 }).join('');
 return header+biographyChapters(bp.chapters||[])+
  detailGroup('活动轨迹',journey?'<ol class="personJourney">'+journey+'</ol>':'')+
  detailGroup('相关政权',countries?'<div class="related">'+countries+'</div>':'')+
  detailGroup('相关君主',(monarchs?'<div class="related bioMonarchChain">'+monarchs+'</div>':'')+rulers)+
  detailGroup('相关事件',events.length?roles+eventList(events):'')+
  (p.sources?.length?detailGroup('史料出处',links(p.sources)):'');
}
function showPerson(name){
 const entry=searchIndex.find(e=>e.key===normalizeDetailKey('person:'+name));if(!entry)return;
 const p=entry.data,events=D.events.filter(e=>p.eventIds.includes(e.id));
 appState.session.activePersonId=appState.session.figureHighlight?.kind==='person'?appState.session.figureHighlight.id:p.id;
 render();
 show('人物 · '+(p.biographyPlan?.dynastyGroup||entry.states.map(id=>byId(id).name).join('、')),renderBiographyReader(p,entry,events),'person:'+p.id);
}
function eventNarrative(e){
 const n=e.narrative;
 const sections=[n?.background,n?.process,n?.result,n?.impact].map(readerText).filter((v,i,all)=>v&&all.indexOf(v)===i);
 const related=(n?.related||[]).map(id=>D.events.find(v=>v.id===id)).filter(Boolean);
 const nearby=related.length?related:D.events.filter(v=>v.id!==e.id&&v.states.some(id=>e.states.includes(id))).sort((a,b)=>Math.abs(a.year-e.year)-Math.abs(b.year-e.year)).slice(0,4);
 return '<div class="eventStory">'+(sections.length?sections:[e.description]).map(v=>prose(v)).join('')+'</div>'+
  (nearby.length?detailGroup(related.length?'相关事件':'同一政权的前后大事',eventList(nearby)):'');
}
function openSearchResult(key){
 key=normalizeDetailKey(key);
 const entry=searchIndex.find(e=>e.key===key);if(!entry)return;prepareDetailNavigation();appState.search.searchTarget=key;for(const id of entry.states)appState.conditions.selected.add(id);appState.session.activeEventId=null;appState.conditions.category='all';$('#category').value='all';appState.layout.mode='both';$('#mode').value='both';if(appState.layout.density==='overview'){appState.layout.density='auto';$('#density').value='auto';}
 if(entry.type==='country'){const s=entry.data;if(s.end<appState.conditions.end){appState.conditions.end=timelineBounds.end;syncViewControls();}appState.layout.px=Math.max(.8,Math.min(24,(vp.clientWidth-labelWidth()-18)/(s.start-Math.max(s.end,appState.conditions.end)+1)));render();vp.scrollLeft=Math.max(0,x(s.start));scrollToSearchState(s.id);showState(s.id);}
 else if(entry.undated){render();scrollToSearchState(entry.states[0]);const r=entry.data;show('在位起讫未详 · '+byId(entry.states[0]).name,'<h3 class="detailTitle">'+escapeHTML(r.name)+'</h3><p>'+escapeHTML(r.known||'在位起讫未详。')+'</p>'+links(r.source?[{title:'采用的世系资料',url:r.source}]:[])+'<button data-action="state" data-id="'+entry.states[0]+'">查看国家世系</button>',entry.key);}
 else{if(Zhou.Time.isYear(entry.year)&&entry.year<appState.conditions.end){appState.conditions.end=timelineBounds.end;syncViewControls();}appState.layout.px=Math.max(7,appState.layout.px);render();if(Zhou.Time.isYear(entry.year))setCursor(entry.year,true);if(entry.states.length)scrollToSearchState(entry.states[0]);if(entry.type==='ruler')showRuler(entry.data.id);else if(entry.type==='person')showSearchPerson(entry);else{const savedQuery=appState.search.query;showEvent(entry.data.id);appState.search.query=savedQuery;$('#search').value=appState.search.query;appState.search.searchTarget=key;render();setCursor(entry.year,true);scrollToSearchState(entry.states[0]);}}
 renderSearchResults();document.querySelectorAll('[data-period]').forEach(b=>b.classList.toggle('active',false));
}
