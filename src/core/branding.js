(function(Zhou){
 'use strict';
 const entries={
  'xia-shang':{logoChar:'商',title:'夏商周初 · 中国朝代时间线',subtitle:'夏后氏 · 殷商 · 岐周',slogan:'商王把都城迁到殷以后',intro:'从盘庚迁殷、武丁与妇好，到牧野之战，看商与周的势力如何消长。',scope:'夏商早期的年代多靠推算。卷中并列传世文献与不同年代方案，商代世系还可参照甲骨卜辞。'},
  zhou:{logoChar:'周',title:'周代列国 · 中国朝代时间线',subtitle:'西周 · 春秋 · 战国',slogan:'平王东迁，诸侯走向前台',intro:'从洛邑的周王室望向齐、晋、秦、楚，看会盟、变法与兼并如何改变列国的版图。',scope:'西周、春秋、战国共列十八个政权。前841年以前的纪年多为推算，周王室止于前256年，时间线可延伸到秦统一。'},
  'qin-han':{logoChar:'汉',title:'秦汉帝国 · 中国朝代时间线',subtitle:'秦朝 · 西汉 · 新朝 · 东汉',slogan:'秦汉之际，谁在争天下',intro:'从秦王政继位到汉献帝禅位，沿楚汉之争、王莽改制与光武中兴，读帝国的分合。',scope:'这一卷跨过公元前后。公元前1年之后就是公元1年。秦的世系向前追溯到非子，方便与周代列国对读。'},
  'three-kingdoms':{logoChar:'三',title:'三国鼎立 · 中国朝代时间线',subtitle:'曹魏 · 蜀汉 · 孙吴',slogan:'从汉末群雄到三国鼎立',intro:'官渡之战后，北方渐归曹操。八年后，赤壁一战又改变了长江两岸的形势。',scope:'从董卓入京读到西晋灭吴。曹操在东汉执政，曹丕称帝后才进入曹魏的帝系。'},
  'wei-jin-nan-bei':{logoChar:'晋',title:'魏晋南北朝 · 中国朝代时间线',subtitle:'两晋 · 十六国 · 南北朝',slogan:'一条长江，南北两部年表',intro:'西晋覆亡后，司马睿在建康立足。向北看，十六国相继兴亡，北魏又统一了北方。',scope:'两晋、十六国和南北朝并列。展开各行可看同时存在的政权，起讫从西晋建立到隋灭陈。'},
  'sui-tang':{logoChar:'唐',title:'隋唐盛世 · 中国朝代时间线',subtitle:'隋朝 · 唐朝（含武周）',slogan:'从长安到洛阳',intro:'隋结束南北分立，唐承隋制。沿着两京的兴衰，读武周代唐、安史之乱与晚唐藩镇。',scope:'从杨坚建隋到朱温代唐。武则天称帝的十五年单列为武周，与前后的唐朝接在同一行。'},
  'five-dynasties':{logoChar:'五',title:'五代十国 · 中国朝代时间线',subtitle:'梁唐晋汉周 · 十国割据',slogan:'中原五代更替，南北诸国并立',intro:'开封、洛阳几度易主的时候，江南的吴与南唐、两浙的吴越，各自走过了怎样的岁月？',scope:'中原的梁、唐、晋、汉、周按先后相接。展开各地政权，可与北宋建立及其后统一中原、江南的过程对照。'},
  'liao-jin-song':{logoChar:'宋',title:'宋辽金夏 · 中国朝代时间线',subtitle:'北宋 · 南宋 · 辽 · 金 · 西夏',slogan:'盟约与战事之间的宋、辽、金',intro:'从澶渊之盟到靖康之变，对照两宋、辽、金与西夏，看各国边界和都城的变迁。',scope:'北宋和南宋接续排列，辽、金、西夏各列一行。选择同一年，可对照各国君主和当年的大事。'},
  yuan:{logoChar:'元',title:'蒙元帝国 · 中国朝代时间线',subtitle:'大蒙古国 · 元朝 · 宋金交替',slogan:'从草原上的汗廷到大都',intro:'蒙古诸汗相继西征。忽必烈定国号为元后，南宋又延续了八年。',scope:'从铁木真称成吉思汗到明军进入大都。蒙古与元的世系连续排列，可同金、南宋和明初对照。'},
  ming:{logoChar:'明',title:'大明王朝 · 中国朝代时间线',subtitle:'明朝 · 后金兴起',slogan:'明朝的两座京城',intro:'朱元璋在南京称帝，朱棣迁都北京。两个多世纪后，北京失守，南明诸政权相继而起。',scope:'明英宗两次在位，正统与天顺分列。明末还可对照后金、大顺、南明与延续到1683年的明郑。'},
  qing:{logoChar:'清',title:'大清帝国 · 中国朝代时间线',subtitle:'后金 · 清朝 · 近代转型',slogan:'从后金兴起到清帝退位',intro:'从关外起兵、入关定都，到晚清变法与辛亥革命，沿清朝帝系读近三百年的变局。',scope:'后金与清接续排列。前段可与明末诸政权对照，末段延伸到1912年清帝退位。'}
 };
 const text=(value,max)=>typeof value==='string'&&value.trim()&&Array.from(value.trim()).length<=max?value.trim():null;
 function resolve(data={},topicId=data.datasetId||data.timeline?.topic){
  const fallback=entries[topicId]||{logoChar:'史',title:'中国朝代时间线',subtitle:'政权 · 人物 · 事件',slogan:'历代兴替'};
  const metadata=data.metadata||{},custom=metadata.branding||metadata.presentation||{};
  const read=(key,max)=>text(custom[key],max)||text(metadata[key],max)||fallback[key];
  const intro=read('intro',99)||'选一个年份，上下对照各地的君主和大事。';
  return {logoChar:read('logoChar',1),title:text(custom.title,32)||text(metadata.shortTitle,32)||fallback.title,subtitle:read('subtitle',60),slogan:read('slogan',80),intro,scope:fallback.scope||intro,statusLabel:'读图与史源'};
 }
 const topicName=topic=>topic?.id==='liao-jin-song'?'宋辽金':topic?.name||topic?.id||'';

 // Remove import annotations only at the reading boundary. Keep the source records intact.
 function readerText(value){
  const text=String(value??'').trim();
  if(text==='所采用年表的年份定位较稳定；“较确定”不表示人物生平与结局已全部核实。')return '';
  if(text==='采用约年、传统推定或年表拟定值，不能据此认定确切日期。')return '年份为推算值。';
  return text.replace(/(?:复用[^。；，\s]{1,18}库[^。；，\s]{0,8}|跨期共用)(?:政权|人物|在位|任期)ID（[^）]*）[。；，]?/g,'')
   .replace(/[；，]与[^。；，]+任期连接同一人物ID(?:（[^）]+）)?/g,'')
   .replace(/，与《[^》]+》专题库(?:共享同一政权实体|在公元220年无缝衔接)/g,'')
   .replace(/，下接周代列国库（[^）]+）|；前1046—前256年完整三十七王谱系无缝接续周代库（atlas\.json）/g,'')
   .replace(/（在位任期复用周代库 zhou-r0）/g,'')
   .replace(/（完整任期至1294年见 yuan\.json）/g,'（在位至1294年）')
   .replace(/（(?:北元任期接续|完整洪武帝任期见) ming\.json）/g,'')
   .replace(/，?完整[^。，）]*?([a-z-]+)\.json/g,'')
   .replace(/^跨期政权（(.*)）$/,'$1').trim();
 }
 Zhou.Branding=Object.freeze({resolve,topicName,readerText});
})(globalThis.Zhou ||= {});
