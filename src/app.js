'use strict';
const D=window.ZHOU_DATA;
const historyService=Zhou.createHistory(D),searchService=Zhou.createSearch(D),storage=Zhou.createStorage(()=>localStorage,D.datasetId&&D.datasetId!=='zhou'?D.datasetId:'');
const combinationModel=Zhou.createCombinationModel(D);
function normalizeCombo(value){return combinationModel.normalize(value);}
const $=s=>document.querySelector(s),byId=historyService.state;
const normalizeDetailKey=searchService.normalizeKey;
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rawTimelineBounds=Zhou.Time.bounds(D),topicPolicy=Zhou.Presentation.topic(D);
const timelineBounds={...rawTimelineBounds,cursor:Zhou.Time.isYear(topicPolicy.cursor)?Math.max(rawTimelineBounds.defaultEnd,Math.min(rawTimelineBounds.start,topicPolicy.cursor)):rawTimelineBounds.cursor},fmt=Zhou.Time.format,range=Zhou.Time.range;
const isZhouTopic=D.timeline?.topic==='zhou';
const timelinePeriods=(D.periods||[]).filter(p=>p.display!==false&&Zhou.Time.isYear(p.start)&&Zhou.Time.isYear(p.end));
const links=arr=>'<div class="sourceLinks">'+(arr||[]).filter(s=>s?.url).map(s=>'<a href="'+escapeHTML(s.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(s.title)+' ↗</a>').join('')+'</div>';
const appState=Zhou.createApplicationState(D),navigation=Zhou.createNavigation();
let viewAdapter,detailSheet,topbar;
const polityColor=s=>Zhou.Presentation.polityColor?.(s,D)||s.color;
const pageEffects={renderPanels(){},persist(){},share(){},rememberDetail(){},recordVisit(){},updateStudy(){}};
function notifyViewChanged(){pageEffects.persist();pageEffects.share();}
function syncViewControls(){viewAdapter.syncControls();}
appState.layout=Zhou.readLayout(Zhou.Presentation.migrateLayout(D,storage.read('zhou-layout-v2',null)),appState.layout,D.states.map(s=>s.id));
function saveLayout(){try{storage.write('zhou-layout-v2',{orderVersion:1,order:appState.layout.stateOrder,rowHeight:appState.layout.rowHeight,viewHeight:appState.layout.viewHeight,fitRows:appState.layout.fitRows,rowHeights:appState.layout.rowHeights});}catch{}}
const builtInCombos=(D.combinations||[]).map(c=>{const normalized=normalizeCombo({...c,timeEncoding:'bce-axis'});return normalized?{...normalized,id:c.id}:null;}).filter(Boolean);
try{const p=storage.read('zhou-pins-v3',[]);if(Array.isArray(p))appState.layout.pinned=new Set(p.filter(id=>byId(id)));const c=storage.read('zhou-comparisons-v3',[]);if(Array.isArray(c))appState.session.savedCombos=c.map(normalizeCombo).filter(Boolean).slice(0,30);}catch{}
const vp=$('#viewport'),chart=$('#chart');
const labelWidth=()=>window.matchMedia('(max-width:680px)').matches?88:124;
const x=y=>(timelineBounds.start-y)*appState.layout.px;
const {normalizeSearch,rulerAliases,personAliases,countryAliases,narrativeText}=Zhou;
const containsSearch=(texts,q=appState.search.query)=>Boolean(normalizeSearch(q))&&texts.some(t=>normalizeSearch(t).includes(normalizeSearch(q)));
const matchRuler=(r,q=appState.search.query)=>containsSearch([...rulerAliases(r),...(r.ministers||[]).flatMap(m=>personAliases(m.name)),...(appState.search.searchDescriptions?[r.description,r.biography?.summary]:[])],q);
const matchEvent=(e,q=appState.search.query)=>containsSearch([e.name,...(e.participants||[]).flatMap(p=>personAliases(p.name)),...(appState.search.searchDescriptions?[narrativeText(e)]:[])],q);
const searchIndex=buildSearchIndex();
const matches=s=>{if(!appState.search.query)return true;const hits=searchMatches(),countries=hits.filter(h=>h.entry.type==='country'&&h.score===200);return (countries.length?countries:hits).some(hit=>hit.entry.states.includes(s.id));};
const densityLevel=()=>appState.layout.density==='overview'?'overview':appState.layout.density==='full'?'detail':appState.layout.px<2.4?'overview':appState.layout.px<7?'standard':'detail';
const activeEvent=()=>D.events.find(e=>e.id===appState.session.activeEventId);
const certaintyLabel={certain:'较确定',inferred:'推定',disputed:'存在异说'};
const certaintyShort={certain:'定',inferred:'推',disputed:'异'};
const readerText=Zhou.Branding.readerText;
const prose=(text,style='')=>readerText(text)?'<p class="'+style+'">'+escapeHTML(readerText(text))+'</p>':'';
function certaintyBadge(d,short=false){
 const level=d?.level||'inferred';
 return '<span class="certainty '+level+'" title="'+escapeHTML(readerText(d?.reason)||certaintyLabel[level])+'">'+(short?certaintyShort[level]:certaintyLabel[level])+'</span>';
}
function datingDetails(d){
 const review={legacy:'沿用原表',partial:'部分校核',reviewed:'纪年已核对'}[d?.reviewStatus];
 return '<div class="datingBlock">'+(review?'<small>'+review+'</small>':'')+prose(d?.reason)+links(d?.sources)+'</div>';
}
function chronologyDetails(r){
 const c=r.chronology||{};
 const dates=[['即位',c.accession],['元年',c.regnalStart],['退位',c.abdication],['去世',c.death]]
  .filter(([,year])=>Zhou.Time.isYear(year)).map(([name,year])=>'<div><span>'+name+'</span><strong>'+fmt(year)+'</strong></div>').join('');
 const ending=c.endKind&&!/具体性质待核实/.test(c.endKind)?fmt(r.end)+' · '+c.endKind:'';
 return (dates?'<div class="chronologyGrid">'+dates+'</div>':'')+
  (c.changes||[]).map(m=>prose(fmt(m.year)+' · '+m.label)).join('')+prose(ending)+prose(c.note,'notice')+links(c.sources);
}
const rulerComparisonStart=historyService.comparisonStart;
const rulersAt=historyService.rulersAt;
function participantCard(p){return '<article class="ministerCard eventPerson"><h5>'+personButton(p.id,p.name)+' <span>'+escapeHTML(byId(p.state)?.name||'')+'</span></h5><p class="relation">'+escapeHTML(p.relation)+'</p>'+(p.affiliationNote?'<p class="notice">'+escapeHTML(p.affiliationNote)+'</p>':'')+'<p>'+escapeHTML(readerText(p.summary))+'</p>'+links(p.sources||[])+'</article>';}
function buildSearchIndex(){return searchService.index;}
let searchResultCache=null;
function searchMatches(q=appState.search.query){
 const states=[...new Set([...appState.conditions.selected,...appState.layout.pinned])],key=JSON.stringify([q,appState.search.searchScope,appState.search.searchDescriptions,appState.search.searchScope==='selected'?states:[]]);
 if(searchResultCache?.key!==key)searchResultCache={key,hits:searchService.search(q,{scope:appState.search.searchScope,descriptions:appState.search.searchDescriptions,states})};
 return searchResultCache.hits;
}
