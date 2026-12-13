function captureDetailFrame(){
 const dialog=$('#detail'),body=$('#detailBody'),focus=document.activeElement;
 const controls=[...(body.querySelectorAll?.('button,a,input,select,summary')||[])];
 return {view:viewAdapter.capture(),detail:dialog.open?{key:navigation.key,tag:$('#detailTag').textContent,html:body.innerHTML,top:dialog.scrollTop,bodyTop:body.scrollTop,focusIndex:controls.indexOf(focus)}:null,focus:focus?{element:focus,id:focus.id,action:focus.dataset?.action,key:focus.dataset?.id}:null};
}
function prepareDetailNavigation(){pageEffects.rememberDetail();navigation.prepare(captureDetailFrame());}
function restoreDetailView(v){viewAdapter.restore(v);}
function updateDetailBack(){const previous=navigation.frames[navigation.frames.length-1];$('#detailBack').textContent=previous?.detail?'返回上一级':previous?.view.query?'返回搜索结果':'返回时间线';}
function restoreDetailFocus(frame){
 let target;
 if(frame.detail)target=[...($('#detailBody').querySelectorAll?.('button,a,input,select,summary')||[])][frame.detail.focusIndex]||$('#detailBack');
 else if(frame.focus){const f=frame.focus;target=f.element?.isConnected?f.element:f.id?document.getElementById?.(f.id):[...document.querySelectorAll('[data-action]')].find(e=>e.dataset.action===f.action&&e.dataset.id===f.key);}
 (target||$('#search')).focus?.({preventScroll:true});
}
// Resolve through the existing search index: route prefixes, display groups and
// legacy undated ordinals are not original source IDs. Unknown/help/cluster
// details intentionally have no correction entry.
function detailCorrectionURL(key=navigation.key){
 const canonical=normalizeDetailKey(key),entry=searchIndex.find(e=>e.key===canonical);
 if(!entry||!['country','ruler','person','event'].includes(entry.type)||typeof Zhou.createCorrectionLink!=='function')return null;
 return Zhou.createCorrectionLink({topic:D.datasetId||D.timeline?.topic,id:entry.data.id,name:entry.data.name,year:appState.conditions.cursor});
}
function detailCorrectionLink(key){
 const url=detailCorrectionURL(key);
 return url?'<p class="notice" data-correction-entry="true"><a data-correction-link="true" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">反馈此条资料问题 ↗</a></p>':'';
}
function refreshDetailCorrectionLink(){
 const link=$('#detailBody').querySelector?.('[data-correction-link]');
 if(link){const url=detailCorrectionURL();if(url)link.setAttribute('href',url);}
}
function detailCrossLinks(key){
 const entry=searchIndex.find(e=>e.key===normalizeDetailKey(key));if(!entry||!['country','person'].includes(entry.type)||typeof Zhou.createEntityLinks!=='function')return '';
 const entries=Zhou.createEntityLinks({index:window.ZHOU_ENTITY_LINKS,data:D,search:searchService}).links(entry.type,entry.data.id);if(!entries.length)return '';
 return '<nav class="crossTopicLinks" aria-label="此条目的其他专题收录"><strong>另见</strong>'+entries.map(link=>'<a data-cross-topic="'+escapeHTML(link.datasetId)+'" href="'+escapeHTML(link.href)+'">前往【'+escapeHTML(Zhou.Branding.topicName({id:link.datasetId,name:link.name}))+'】 →</a>').join('')+'</nav>';
}
function show(tag,html,key=null){
 prepareDetailNavigation();navigation.enter(key);
 navigation.key=key;$('#detailTag').textContent=tag;$('#detailBody').innerHTML=html+detailCrossLinks(key)+detailCorrectionLink(key);updateDetailBack();if(!$('#detail').open)$('#detail').showModal();$('#detailBack').focus?.({preventScroll:true});$('#detail').scrollTop=0;$('#detailBody').scrollTop=0;pageEffects.recordVisit(key);pageEffects.share();detailSheet?.sync();
}
function backDetail(){
 pageEffects.rememberDetail();const frame=navigation.back();if(!frame){closeDetail();return;}navigation.pending=null;restoreDetailView(frame.view);
 if(frame.detail){navigation.key=frame.detail.key;$('#detailTag').textContent=frame.detail.tag;$('#detailBody').innerHTML=frame.detail.html;refreshDetailCorrectionLink();updateDetailBack();restoreDetailFocus(frame);$('#detail').scrollTop=frame.detail.top;$('#detailBody').scrollTop=frame.detail.bodyTop;}
 else{navigation.key=null;appState.session.activePersonId=appState.session.figureHighlight?.kind==='person'?appState.session.figureHighlight.id:null;render();$('#detail').close();navigation.frames=[];restoreDetailFocus(frame);}pageEffects.updateStudy();pageEffects.share();detailSheet?.sync();
}
function closeDetail(restore=true){pageEffects.rememberDetail();navigation.key=null;appState.session.activePersonId=appState.session.figureHighlight?.kind==='person'?appState.session.figureHighlight.id:null;render();const root=navigation.frames[0];navigation.pending=null;navigation.frames=[];if(restore&&root)restoreDetailView(root.view);$('#detail').close();if(root)restoreDetailFocus({...root,detail:null});pageEffects.updateStudy();pageEffects.share();detailSheet?.sync();}
// Section jumps stay inside the existing dialog: no new route, history frame,
// scroll owner or Escape handler. Native button inputs retain keyboard activation.
function detailSectionNavigation(hasUndated=false){
 const entries=[['detail-dating','纪年与异说'],['detail-sources','史源核查'],...(hasUndated?[['undated-lineage','未定年世系']]:[])];
 return '<nav class="detailSectionNav" aria-label="详情章节">'+entries.map(([id,label])=>'<input type="button" id="jump-'+id+'" value="'+label+'" aria-label="跳至'+label+'" aria-controls="'+id+'" data-detail-section="'+id+'">').join('')+'</nav>';
}
function focusDetailSection(id){
 if(!['detail-dating','detail-sources','undated-lineage'].includes(id))return false;
 const section=$('#detailBody').querySelector?.('#'+id);
 if(!section)return false;
 section.focus?.({preventScroll:true});section.scrollIntoView?.({block:'start',inline:'nearest',behavior:'auto'});return true;
}
function chronologyOpinionDate(opinion){
 const valid=Zhou.Time.isYear;
 if(valid(opinion.start)&&valid(opinion.end))return range(opinion.start,opinion.end);
 if(valid(opinion.year))return fmt(opinion.year);
 if(valid(opinion.start))return fmt(opinion.start)+'—终点未定';
 if(valid(opinion.end))return '起点未定—'+fmt(opinion.end);
 return '未列出可定位的年份或区间';
}
function chronologyDatingDetails(record){
 const d=record.dating,alternatives=d?.alternatives||[];
 const details=datingDetails(d);
 if(!alternatives.length)return details;
 const adopted=Zhou.Time.isYear(record.year)?eventDateLabel(record):range(record.start,record.end,Boolean(record.approx||record.approxStart||record.approxEnd));
 return details+'<details class="dateOpinions"><summary>对照不同纪年 · '+alternatives.length+' 条</summary>'+
  '<div class="chronologyComparison"><article class="chronologyAdopted"><h5>时间线采用</h5><strong class="chronologyDate">'+escapeHTML(adopted)+'</strong></article>'+
  alternatives.map(a=>'<article class="chronologyAlternative"><h5>'+escapeHTML(a.label)+'</h5><strong class="chronologyDate">'+escapeHTML(chronologyOpinionDate(a))+'</strong><p>'+escapeHTML(a.explanation)+'</p>'+links(a.sources)+'</article>').join('')+'</div></details>';
}
function detailHeading(record,date,hasUndated=false){
 return '<h3 class="detailTitle">'+escapeHTML(record.name)+'</h3><div class="detailMeta"><span class="datebadge">'+escapeHTML(date)+'</span>'+certaintyBadge(record.dating)+detailSectionNavigation(hasUndated)+'</div>';
}
function detailGroup(title,body){
 return body?'<section class="detailSection"><h4>'+escapeHTML(title)+'</h4>'+body+'</section>':'';
}
function referenceSections(record,sources,extra=''){
 return '<section class="detailSection" id="detail-dating" tabindex="-1" aria-label="纪年与异说"><h4>纪年与异说</h4>'+extra+chronologyDatingDetails(record)+'</section>'+
  '<section class="detailSection" id="detail-sources" tabindex="-1" aria-label="史料出处"><h4>史料出处</h4>'+links(sources)+'</section>';
}
function undatedLineageDetails(state){
 if(!state.undated?.length)return '';
 return '<section class="detailSection" id="undated-lineage" tabindex="-1" aria-labelledby="undated-lineage-title"><h4 id="undated-lineage-title">未定位的君主与前期领袖</h4><p class="notice">以下按世系排列，在位起讫未详。</p><ol class="undatedLineage">'+state.undated.map(r=>'<li id="'+escapeHTML(r.id)+'" data-undated-id="'+escapeHTML(r.id)+'"><button class="listitem" data-action="searchHit" data-id="undated:'+escapeHTML(r.id)+'">'+escapeHTML(r.name)+(r.person?' · '+escapeHTML(r.person):'')+'<small>'+escapeHTML(r.known||'在位起讫不详')+'</small></button></li>').join('')+'</ol></section>';
}
// Restored detail HTML can contain an older reference-line year. Refresh on
// restore and immediately before native link activation (including middle-click
// and the context menu), without intercepting navigation or submitting an Issue.
for(const type of ['click','auxclick','contextmenu','focusin'])$('#detailBody').addEventListener(type,event=>{
 const link=event.target.closest?.('[data-correction-link]');if(!link)return;
 const url=detailCorrectionURL();if(url)link.setAttribute('href',url);else event.preventDefault();
});
$('#detailBody').addEventListener('click',event=>{
 const control=event.target.closest?.('[data-detail-section]');
 if(control)focusDetailSection(control.dataset.detailSection);
});
function sameYearTenureDetails(state,ruler){
 const peers=state.rulers.filter(r=>r.start===ruler.start||r.end===ruler.start);if(peers.length<2)return '';
 return '<section class="detailSection sameYearTenures"><h4>'+fmt(ruler.start)+'的君位更替与并立</h4><p class="notice">同年可能有多人先后在位，也可能并立。复位另列。</p>'+peers.map((r,i)=>'<button class="listitem" data-action="ruler" data-id="'+escapeHTML(r.id)+'"'+(r.id===ruler.id?' disabled aria-current="true"':'')+'>'+(i+1)+' · '+escapeHTML(r.name)+'<small>'+range(r.start,r.end,r.approx)+' · '+escapeHTML(r.role||'任期')+'</small></button>').join('')+'</section>';
}
function showRuler(id){
 const s=D.states.find(s=>s.rulers.some(r=>r.id===id));if(!s)return;const r=s.rulers.find(r=>r.id===id);
 const es=historyService.eventsInRange({from:rulerComparisonStart(r),to:r.end,states:[s.id]});
 const linkedPerson=r.personId?historyService.person(r.personId):null;
 const bio=r.biography||{summary:r.description||linkedPerson?.summary,sources:linkedPerson?.sources};
 const ministers=(r.ministers||[]).map(m=>{
  const relation=m.relation==='与'+r.name+'相关的'+m.role?'':m.relation;
  return '<article class="ministerCard"><h5>'+personButton(m.id,m.name)+' <span>'+escapeHTML(m.role)+'</span></h5>'+prose(relation,'relation')+prose(m.summary)+links(m.sources)+'</article>';
 }).join('');
 const sources=[...(r.source?[{title:isZhouTopic&&r.source.includes('wikisource')?'《史记》相关年表':'君主纪年表',url:r.source}]:[]),...(r.sources||[]),...(bio.sources||[])].filter(v=>v?.url).filter((v,i,a)=>a.findIndex(w=>w.url===v.url)===i);
 const name=r.person?.replace(/（$/,'');
 const person=linkedPerson?'<p class="notice">人物小传 · '+personButton(linkedPerson.id,linkedPerson.name)+'</p>':
  name&&name!==r.name&&!bio.summary?.includes(name)?prose('记载名 · '+name,'notice'):'';
 const notes=[bio.summary,bio.note,r.note,r.associationNote].map(readerText).filter((v,i,all)=>v&&all.indexOf(v)===i&&v!==r.dating?.reason);
 show(s.name+' · '+r.role,detailHeading(r,range(r.start,r.end,r.approx))+person+
  notes.map((v,i)=>prose(v,i?'':'readerLead')).join('')+
  (es.length?detailGroup('在位期间',eventList(es)):'')+
  detailGroup('相关人物',ministers)+sameYearTenureDetails(s,r)+referenceSections(r,sources,chronologyDetails(r))+
  '<div class="related"><button data-action="state" data-id="'+s.id+'">查看'+s.name+'全部世系</button><button data-action="locate" data-id="'+r.start+'">定位在位起点</button></div>','ruler:'+id);
}
const eventList=es=>es.length?es.sort((a,b)=>b.year-a.year).map(e=>'<button class="listitem" data-action="event" data-id="'+e.id+'">'+range(e.year,isIntervalEvent(e)?e.endYear:e.year,e.approx)+' · '+escapeHTML(e.name)+'<small>'+e.kind+' · '+e.states.map(id=>byId(id).name).join('、')+'</small></button>').join(''):'<p class="notice">这一时期的重大事件尚未收录。</p>';
function focusEvent(id){const e=D.events.find(e=>e.id===id);if(!e)return;appState.session.activeEventId=id;appState.search.searchTarget=null;if(appState.layout.density==='overview'){appState.layout.density='auto';$('#density').value='auto';}appState.search.query='';$('#search').value='';appState.conditions.category='all';$('#category').value='all';appState.layout.mode='both';$('#mode').value='both';for(const state of e.states)appState.conditions.selected.add(state);if(e.year<appState.conditions.end){appState.conditions.end=timelineBounds.end;syncViewControls();}appState.layout.px=Math.max(7,appState.layout.px);const referenceYear=eventReferenceYear(e);setCursor(referenceYear);render();setCursor(referenceYear,true);}
function renderEventFocus(){const e=activeEvent(),box=$('#eventFocus');box.hidden=!e;if(!e){box.innerHTML='';return;}box.innerHTML='<div class="focusHeading"><strong>'+eventDateLabel(e)+' · '+escapeHTML(e.name)+'</strong>'+certaintyBadge(e.dating)+'<button data-action="relatedOnly" data-id="'+e.id+'">仅比较相关国家</button><button data-action="event" data-id="'+e.id+'">事件详情</button><button data-action="clearEvent" aria-label="清除事件联动">清除联动</button></div><div class="focusCountries">'+e.states.map(id=>{const state=byId(id),rulers=rulersAt(state,eventReferenceYear(e));return '<span class="focusCountry"><b>'+state.name+'</b> '+(rulers.length?rulers.map(r=>'<button data-action="ruler" data-id="'+r.id+'">'+escapeHTML(r.name)+'</button>').join(' / '):'君主纪年待考')+'</span>';}).join('')+'</div><div class="focusPeople">'+(e.participants.length?'<span>相关人物</span>'+e.participants.map((p,i)=>'<button class="personChip" data-action="participant" data-id="'+e.id+':'+i+'" title="'+escapeHTML(p.relation)+'">'+escapeHTML(p.name)+' · '+byId(p.state).name+'</button>').join(''):'')+'</div>';}
function showEvent(id){const e=D.events.find(e=>e.id===id);if(!e)return;prepareDetailNavigation();focusEvent(id);
 const contemporaries=e.states.map(id=>{const state=byId(id);return '<article class="contemporary"><b>'+state.name+'</b><div>'+ (rulersAt(state,eventReferenceYear(e)).map(r=>'<button data-action="ruler" data-id="'+r.id+'">'+escapeHTML(r.name)+' · '+range(r.start,r.end,r.approx)+'</button>').join('')||'<p class="notice">君主纪年待考</p>')+'</div></article>';}).join('');
 const ref=isIntervalEvent(e)?'参考年 '+fmt(eventReferenceYear(e))+'在位君主':'当年在位君主';
 show(e.kind+' · 事件',detailHeading(e,range(e.year,isIntervalEvent(e)?e.endYear:e.year,e.approx))+
  eventNarrative(e)+detailGroup('相关人物',e.participants.map(participantCard).join(''))+
  detailGroup(ref,contemporaries)+referenceSections(e,e.sources)+
  '<div class="related"><button data-action="eventChart" data-id="'+e.id+'">在时间线上查看</button></div>','event:'+id);
}
function showState(id){
 const s=byId(id);if(!s)return;
 const sources=s.sources?.length?s.sources:isZhouTopic?[D.sources[2],D.sources[3]].filter(Boolean):D.sources;
 const rulers=s.rulers.map(r=>'<button class="listitem" data-action="ruler" data-id="'+r.id+'">'+escapeHTML(r.name)+(r.person&&r.person!==r.name?' · '+escapeHTML(r.person.replace(/（$/,'')):'')+'<small>'+range(r.start,r.end,r.approx)+' · '+escapeHTML(r.role)+'</small></button>').join('');
 const events=D.events.filter(e=>e.states.includes(s.id));
 const note=readerText(s.note),ending=readerText(s.ending);
 const record=note&&note===readerText(s.dating?.reason)?{...s,dating:{...s.dating,reason:''}}:s;
 show(isZhouTopic&&s.id==='zhou'?'周王室':'政权 · '+(s.region||s.name),
  detailHeading(s,range(s.start,s.end,s.approxStart||s.approxEnd),Boolean(s.undated?.length))+
  prose(note,'readerLead')+(ending!==note?prose(ending):'')+
  detailGroup('君主与领袖',rulers)+undatedLineageDetails(s)+
  (events.length?detailGroup('大事年表',eventList(events)):'')+referenceSections(record,sources),'country:'+id);
}
function showAbout(){
 const brand=Zhou.Branding.resolve(D);
 const periods=timelinePeriods.map(p=>prose(p.name+' · '+range(p.start,p.end))).join('');
 show('读图与史源','<h3 class="detailTitle">'+escapeHTML(brand.title)+'</h3>'+
  prose('横向看年代，纵向看同一年各地的君主和大事。点人名读生平，点菱形看事件。放大时间线，会显示更多姓名和年份。','readerLead')+
  detailGroup('范围与分期',prose(brand.scope)+periods+(isZhouTopic?prose('这里从前770年算起春秋，从前475年算起战国。也有学者以晋阳之战（前453年）或三家列侯（前403年）为战国的开端。'):''))+
  detailGroup('纪年怎么看',prose('斜纹和虚线提示年代有不确定之处。“定”表示年份较确定，“推”表示年份靠推算，“异”表示文献或年表有不同说法。点开条目可以核对依据。')+
   prose('即位和元年有时相差一年。同一年里可能有几位君主先后在位。没有确切起讫的君主，按世系列在各国年表之后。'))+
  (isZhouTopic?detailGroup('灭亡与复国',prose('陈、蔡有过复国，断开的线段对应亡国的岁月。姜齐与田齐、晋与曲沃分层排列。赵、燕的余部延续到前222年，卫延续到前209年，超出图幅。')):'')+
  detailGroup('比较与保存',prose('点击国名旁的“钉”固定该行。把常看的政权和年代保存为研究组合，可在浏览器里再次打开，也能导出到其他设备。'))+
  detailGroup('参考资料',links(D.sources)));
}

function openDetailKey(key){
 if(key.startsWith('person:'))showPerson(key.slice(7));else if(key.startsWith('ruler:'))showRuler(key.slice(6));else if(key.startsWith('country:'))showState(key.slice(8));else if(key.startsWith('event:'))showEvent(key.slice(6));else if(key.startsWith('cluster:')){const events=key.slice(8).split(',').map(historyService.event);show('密集事件 · 按年代展开','<h3 class="detailTitle">'+events.length+'条事件</h3>'+eventList(events),key);}else openSearchResult(key);
}
