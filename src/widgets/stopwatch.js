function createStopwatchWidget(opts={}){
  let d=ClassBoardCore.data('stopwatch',opts.data),lastState='',lastShape='';
  const elapsed=()=>Math.min(86400000,d.elapsed+(d.running&&d.startedAt?Math.max(0,Date.now()-d.startedAt):0));
  const {id,element,body}=WidgetManager.create('stopwatch','ストップウォッチ','◴','<div class="stopwatch-content"><div class="stopwatch-visual"><div class="stopwatch-display" role="timer" aria-label="経過時間"><span class="stopwatch-main">00:00</span><span class="stopwatch-ms">.00</span></div></div><div class="stopwatch-actions"><button class="button primary sw-start-btn"></button><button class="button sw-lap-btn">ラップ</button><button class="icon-button sw-reset-btn" aria-label="ストップウォッチをリセット" title="リセット"></button></div><ol class="lap-list" aria-label="ラップ記録" hidden></ol></div>',Object.assign({width:420,height:320},opts));
  const content=body.querySelector('.stopwatch-content'),visual=body.querySelector('.stopwatch-visual'),display=body.querySelector('.stopwatch-display'),main=body.querySelector('.stopwatch-main'),ms=body.querySelector('.stopwatch-ms'),start=body.querySelector('.sw-start-btn'),laps=body.querySelector('.lap-list'),lapButton=body.querySelector('.sw-lap-btn');
  const panel=document.createElement('div');panel.className='stopwatch-settings';
  panel.innerHTML='<label class="sw-size-label">数字の大きさ <output class="sw-size-value"></output><input class="sw-size" type="range" min="60" max="140" step="5" aria-label="ストップウォッチの数字の大きさ"></label><div class="sw-size-ends"><span>小さく</span><button type="button" class="button small sw-size-reset">標準に戻す</button><span>大きく</span></div><label class="sw-precision-label"><input class="sw-precision" type="checkbox"> 1/100秒を表示する</label>';
  const sizeInput=panel.querySelector('.sw-size'),sizeValue=panel.querySelector('.sw-size-value'),precision=panel.querySelector('.sw-precision');
  sizeInput.value=d.fontScale;sizeValue.textContent=d.fontScale+'%';precision.checked=d.showHundredths;
  setClassControl(body.querySelector('.sw-reset-btn'),'reset');
  function fmt(value){const seconds=Math.floor(value/1000),m=Math.floor(seconds/60)%60,s=String(seconds%60).padStart(2,'0');return seconds>=3600?Math.floor(seconds/3600)+':'+String(m).padStart(2,'0')+':'+s:String(m).padStart(2,'0')+':'+s;}
  function fit(){
    const w=visual.clientWidth,h=visual.clientHeight;if(!w||!h)return;
    // Measure the actual glyphs independently of the grid, then use the available space.
    display.style.fontSize='100px';
    const maxSize=100*Math.min(w/Math.max(1,display.scrollWidth),h/Math.max(1,display.scrollHeight))*.96;
    display.style.fontSize=Math.max(1,maxSize*Math.min(1,.9*d.fontScale/100))+'px';
  }
  function render(){
    const value=elapsed();if(d.running&&value>=86400000){d.elapsed=value;d.running=false;d.startedAt=null;WidgetManager.change();}
    const text=fmt(value),fraction='.'+String(Math.floor(value%1000/10)).padStart(2,'0');
    if(main.textContent!==text)main.textContent=text;if(ms.textContent!==fraction)ms.textContent=fraction;ms.hidden=!d.showHundredths;
    const state=d.running?'running':value>=86400000?'limit':value>0?'paused':'idle';
    if(state!==lastState){setClassControl(start,d.running?'pause':'play',d.running?ClassBoardWords.text('一時停止','とめる'):state==='paused'?'つづき':ClassBoardWords.text('開始','はじめる'));lastState=state;}
    start.disabled=value>=86400000;lapButton.disabled=value<=0||d.laps.length>=100;
    const shape=text.length+'-'+d.showHundredths;if(shape!==lastShape){lastShape=shape;fit();}
  }
  function renderLaps(){
    laps.hidden=!d.laps.length;content.classList.toggle('has-laps',!!d.laps.length);
    laps.replaceChildren(...d.laps.map((value,i)=>{const li=document.createElement('li');li.className='lap-item';const label=document.createElement('span'),time=document.createElement('span');label.textContent='ラップ '+(i+1);time.textContent=fmt(value)+(d.showHundredths?'.'+String(Math.floor(value%1000/10)).padStart(2,'0'):'');li.append(label,time);return li;}).reverse());fit();
  }
  start.onclick=()=>{if(elapsed()>=86400000)return;WidgetManager.beforeChange();if(d.running){d.elapsed=elapsed();d.running=false;d.startedAt=null;}else{d.running=true;d.startedAt=Date.now();}render();WidgetManager.change();};
  lapButton.onclick=()=>{if(elapsed()<=0||d.laps.length>=100)return;WidgetManager.beforeChange();d.laps.push(elapsed());renderLaps();render();WidgetManager.change();};
  body.querySelector('.sw-reset-btn').onclick=()=>{WidgetManager.beforeChange();d={...d,elapsed:0,startedAt:null,running:false,laps:[]};renderLaps();render();WidgetManager.change();};
  function setSize(value){WidgetManager.beforeChange();d.fontScale=ClassBoardCore.clamp(Number(value),60,140,100);sizeInput.value=d.fontScale;sizeValue.textContent=d.fontScale+'%';fit();WidgetManager.change();}
  sizeInput.oninput=()=>setSize(sizeInput.value);panel.querySelector('.sw-size-reset').onclick=()=>setSize(100);
  precision.onchange=()=>{WidgetManager.beforeChange();d.showHundredths=precision.checked;render();renderLaps();WidgetManager.change();};
  const observer=new ResizeObserver(fit);observer.observe(visual);element.addEventListener('widget-resize',fit);
  const interval=setInterval(render,80);WidgetManager.setSerializer(id,()=>d);WidgetManager.setSettings(id,panel);WidgetManager.setCleanup(id,()=>{clearInterval(interval);observer.disconnect();});
  render();renderLaps();document.fonts?.ready.then(()=>{if(element.isConnected)fit();});
}
