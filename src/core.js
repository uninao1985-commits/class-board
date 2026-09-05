/* Data-only classroom model. No network, DOM or third-party dependencies. */
(function(root){
  'use strict';
  const TYPES=['clock','timer','vtimer','stopwatch','calendar','text','randomizer','image','sound','activity','qr'];
  const WIDTH=1200,HEIGHT=700,KEY='class-board:v5',BACKUP=KEY+':backup';
  const BACKGROUNDS={paper:'#f8f9fd',board:'#173f38',night:'#1e2944',sky:'#e8f2fc',warm:'#fff6e6',gradient1:'linear-gradient(135deg,#0f0c29,#302b63,#24243e)',gradient2:'linear-gradient(135deg,#141e30,#243b55)',gradient3:'linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)',gradient4:'linear-gradient(135deg,#2d1b69,#11998e)',gradient5:'linear-gradient(135deg,#232526,#414345)',pastel1:'linear-gradient(135deg,#ffecd2,#fcb69f)',pastel2:'linear-gradient(135deg,#a1c4fd,#c2e9fb)',pastel3:'linear-gradient(135deg,#fbc2eb,#a6c1ee)',pastel4:'linear-gradient(135deg,#d4fc79,#96e6a1)',pastel5:'linear-gradient(135deg,#fdcbf1,#e6dee9)',pastel6:'linear-gradient(135deg,#fff1eb,#ace0f9)',pastel7:'linear-gradient(135deg,#ffeaa7,#dfe6e9)',solid1:'#1a1a2e',solid2:'#f8f9fa',solid3:'#e8f4f8',solid4:'#fff8e7'};
  const copy=v=>JSON.parse(JSON.stringify(v));
  const CLOCK_PALETTES={
    classic:{name:'ホワイト',face:'#ffffff',hour:'#99500b',minute:'#315aa3',text:'#34405b'},
    sky:{name:'ブルー',face:'#edf5ff',hour:'#6741a0',minute:'#125e85',text:'#233c5a'},
    forest:{name:'グリーン',face:'#eef7f2',hour:'#785014',minute:'#17675d',text:'#25453d'},
    rose:{name:'ピンク',face:'#fff1f3',hour:'#993e65',minute:'#515494',text:'#553440'},
    night:{name:'ダーク',face:'#182238',hour:'#ffcd7b',minute:'#8dd5ff',text:'#f2f6ff'},
    mono:{name:'モノクロ',face:'#ffffff',hour:'#171717',minute:'#171717',text:'#171717'}
  };
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const clamp=(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
  const string=(v,max,fallback='')=>typeof v==='string'?v.slice(0,max):fallback;
  let serial=0;
  const id=()=>root.crypto?.randomUUID?.()||'c-'+Date.now().toString(36)+'-'+(++serial);
  function timer(raw={}){return {total:clamp(raw.total,1000,5999000,300000),remaining:clamp(raw.remaining,0,5999000,300000),endAt:Number.isFinite(raw.endAt)&&raw.endAt>0?raw.endAt:null,status:['idle','running','paused','done'].includes(raw.status)?raw.status:'idle',sound:raw.sound!==false,mode:raw.mode==='apple'?'apple':'dial',apples:Math.round(clamp(raw.apples,1,20,5)),showNumbers:raw.showNumbers!==false};}
  const remaining=(t,now=Date.now())=>t.status==='running'&&t.endAt?Math.max(0,t.endAt-now):t.remaining;
  function start(t,now=Date.now()){const n=timer(t),left=remaining(n,now);if(left<=0)return n;return {...n,status:'running',remaining:left,endAt:now+left};}
  const pause=(t,now=Date.now())=>({...timer(t),remaining:remaining(t,now),endAt:null,status:remaining(t,now)>0?'paused':'done'});
  const reset=t=>({...timer(t),remaining:t.total,endAt:null,status:'idle'});
  const setDuration=(t,ms)=>{const total=clamp(ms,1000,5999000,300000);return {...timer(t),total,remaining:total,endAt:null,status:'idle'};};
  function extend(t,ms,now=Date.now()){const left=clamp(remaining(t,now)+ms,0,5999000),total=clamp(t.total+ms,1000,5999000);return {...timer(t),total,remaining:left,endAt:t.status==='running'?now+left:null,status:left<=0?'done':t.status==='done'?'paused':t.status};}
  function webURL(value){
    if(typeof value!=='string')return '';const text=value.trim();if(!text||text.length>2048||/[\s\\\u0000-\u001f]/.test(text))return '';
    try{const u=new URL(text);return ['https:','http:'].includes(u.protocol)&&u.hostname&&u.href.length<=2048?u.href:'';}catch{return '';}
  }
  function data(type,raw={}){
    const d=record(raw)?raw:{};
    if(type==='qr')return {url:webURL(d.url)};
    if(type==='timer'||type==='vtimer')return timer(d);
    if(type==='text')return {html:string(d.html,100000),fontSize:clamp(d.fontSize,16,120,40),align:d.align==='center'?'center':'left',title:string(d.title,30,'めあて'),color:/^#[0-9a-f]{6}$/i.test(d.color)?d.color:'#28324b'};
    if(type==='clock')return {mode:['both','digital','analog'].includes(d.mode)?d.mode:'both',edu:d.edu===true,is24h:d.is24h!==false,showAnswer:d.showAnswer!==false,showDate:typeof d.showDate==='boolean'?d.showDate:!d.edu,fontScale:clamp(d.fontScale,60,140,100),palette:Object.hasOwn(CLOCK_PALETTES,d.palette)?d.palette:'classic',colors:Object.fromEntries(['face','hour','minute','text'].map(key=>[key,record(d.colors)&&/^#[a-f\d]{6}$/i.test(d.colors[key])?d.colors[key]:null]))};
    if(type==='image')return {src:typeof d.src==='string'&&d.src.length<=1800000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d.src)?d.src:'',alt:string(d.alt,160,'授業用の画像')};
    if(type==='randomizer')return {names:string(d.names,10000),noRepeat:d.noRepeat!==false,used:Array.isArray(d.used)?d.used.filter(s=>typeof s==='string').slice(0,300).map(s=>s.slice(0,100)):[],result:string(d.result,100,'？')};
    if(type==='stopwatch')return {elapsed:clamp(d.elapsed,0,86400000,0),startedAt:Number.isFinite(d.startedAt)&&d.startedAt>0?d.startedAt:null,running:d.running===true,laps:Array.isArray(d.laps)?d.laps.filter(Number.isFinite).slice(0,100).map(v=>clamp(v,0,86400000)):[],fontScale:clamp(d.fontScale,60,140,100),showHundredths:d.showHundredths!==false};
    if(type==='calendar')return {offset:Math.round(clamp(d.offset,-1200,1200,0))};
    if(type==='sound')return {volume:clamp(d.volume,0,1,.5)};
    if(type==='activity')return {mode:['listen','solo','pair','group','whole','attention'].includes(d.mode)?d.mode:'solo',voice:Math.round(clamp(d.voice,0,3,0))};
    return {};
  }
  function widget(raw){if(!record(raw)||!TYPES.includes(raw.type))return null;const width=clamp(raw.width,220,WIDTH,340),height=clamp(raw.height,180,HEIGHT,280);return {id:string(raw.id,100,id()),type:raw.type,x:clamp(raw.x,0,WIDTH-width,30),y:clamp(raw.y,0,HEIGHT-height,30),width,height,bgState:[0,1,2].includes(raw.bgState)?raw.bgState:0,color:/^#[a-f\d]{6}$/i.test(raw.color)?raw.color:null,data:data(raw.type,raw.data)};}
  function screen(raw){if(!record(raw))throw Error('画面の形式が正しくありません。');return {id:string(raw.id,100,id()),name:string(raw.name,40,'授業の画面'),reading:raw.reading==='easy'?'easy':'standard',snap:raw.snap!==false,bg:Object.hasOwn(BACKGROUNDS,raw.bg)?raw.bg:'paper',bgColor:/^#[a-f\d]{6}$/i.test(raw.bgColor)?raw.bgColor:null,widgets:(Array.isArray(raw.widgets)?raw.widgets:[]).slice(0,40).map(widget).filter(Boolean)};}
  function normalize(raw){if(!record(raw)||raw.version!==5||!Array.isArray(raw.screens)||!raw.screens.length||raw.screens.length>30)throw Error('このファイルは対応する授業データではありません。');const screens=raw.screens.map(screen),ids=new Set();for(const s of screens){if(ids.has(s.id))s.id=id();ids.add(s.id);const wids=new Set();for(const w of s.widgets){if(wids.has(w.id))w.id=id();wids.add(w.id);}}return {version:5,current:screens.some(s=>s.id===raw.current)?raw.current:screens[0].id,screens};}
  const w=(type,x,y,width,height,d)=>widget({id:id(),type,x,y,width,height,data:d});
  const templates=[{id:'daily',name:'いつもの授業',mark:'▦',description:'めあて・残り時間・活動・時計'}, {id:'morning',name:'朝の会',mark:'☀',description:'今日の日付と、一日の見通し'}, {id:'solo',name:'ひとりで考える',mark:'✎',description:'自分の考えを書く時間に'}, {id:'talk',name:'話し合い',mark:'◎',description:'考えを伝え合う時間に'}, {id:'reflect',name:'振り返り',mark:'↗',description:'学びを言葉にする時間に'}, {id:'blank',name:'白紙からつくる',mark:'＋',description:'好きなツールを自由に配置'}];
  function template(key){const t=templates.find(t=>t.id===key)||templates[0];const s={id:id(),name:t.name,reading:'easy',snap:true,bg:'paper',bgColor:null,widgets:[]};if(key==='blank')return s;
    const messages={daily:['きょうのめあて','きょうのめあてを\nここにかきましょう。'],morning:['あさのかい','1　あいさつ\n2　きょうの よてい\n3　みんなへの おしらせ'],solo:['じぶんの かんがえを もとう','じぶんの かんがえと、わけを\nノートに かこう。'],talk:['かんがえを つたえあおう','ともだちの はなしを\nさいごまで きこう。\nおなじところ・ちがうところを\nみつけよう。'],reflect:['きょうの ふりかえり','きょう わかったことは？\nともだちから まなんだことは？\nつぎに かんがえたいことは？']};const [title,content]=messages[key]||messages.daily;
    s.widgets=[w('text',28,28,732,360,{title,html:content.replace(/\n/g,'<br>'),fontSize:46}),w(key==='morning'?'calendar':'timer',784,28,388,644,key==='morning'?{}:{total:300000,remaining:300000,sound:false}),w('activity',28,412,352,260,{mode:key==='talk'?'group':key==='morning'?'listen':'solo',voice:key==='talk'?2:0}),w('clock',404,412,356,260,{mode:'digital'})];return s;
  }
  function fresh(){const s=template('daily');return {version:5,current:s.id,screens:[s]};}
  function duplicate(s){const n=copy(s);n.id=id();n.name=(n.name+' のコピー').slice(0,40);n.widgets.forEach(w=>{w.id=id();if(['timer','vtimer'].includes(w.type))w.data=reset(w.data);if(w.type==='stopwatch')w.data={...w.data,elapsed:0,startedAt:null,running:false,laps:[]};});return n;}
  function migrate(legacy,current){if(!record(legacy)||!Object.keys(legacy).length)throw Error('旧データがありません。');const screens=Object.entries(legacy).slice(0,30).map(([sid,s])=>{let textIndex=0,randIndex=0;const widgets=(Array.isArray(s.widgets)?s.widgets:[]).map(raw=>{const n={...raw,id:id(),data:{}};if(raw.type==='text')n.data.html=s.textContents?.[textIndex++]||'';if(raw.type==='randomizer')n.data.names=s.randNames?.[randIndex++]||'';return n;});return screen({...s,id:sid,widgets});});return normalize({version:5,current,screens});}
  function load(storage){let damaged=false;try{for(const key of [KEY,BACKUP]){try{const raw=storage.getItem(key);if(raw)return {state:normalize(JSON.parse(raw)),source:key===KEY?'saved':'backup'};}catch{damaged=true;}}const old=storage.getItem('cts-screens');if(old)return {state:migrate(JSON.parse(old),storage.getItem('cts-currentScreen')),source:'legacy'};return {state:fresh(),source:damaged?'damaged':'new'};}catch{return {state:fresh(),source:'unavailable'};}}
  function save(storage,state){const serialized=JSON.stringify(normalize(state));try{const previous=storage.getItem(KEY);storage.setItem(KEY,serialized);if(previous){try{normalize(JSON.parse(previous));storage.setItem(BACKUP,previous);}catch{}}return true;}catch{return false;}}
  const api={TYPES,WIDTH,HEIGHT,KEY,BACKUP,BACKGROUNDS,CLOCK_PALETTES,copy,id,clamp,webURL,data,widget,screen,normalize,templates,template,fresh,duplicate,migrate,load,save,timer,remaining,start,pause,reset,setDuration,extend};
  root.ClassBoardCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
