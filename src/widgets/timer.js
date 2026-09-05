let classBoardAudio=null;
function primeClassBoardAudio(){try{classBoardAudio ||=new (window.AudioContext||window.webkitAudioContext)();classBoardAudio.resume().catch(()=>{});}catch{}}
function playChimeAlarm(element){
  if(classBoardAudio?.state==='running'){const ctx=classBoardAudio;[523.25,659.25,783.99].forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*.22;osc.type='sine';osc.frequency.value=freq;osc.connect(gain);gain.connect(ctx.destination);gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.13,start+.02);gain.gain.exponentialRampToValueAtTime(.001,start+.85);osc.start(start);osc.stop(start+.9);});}
  if(element)element.classList.add('timer-complete');
}
function formatClassTime(ms){const seconds=Math.ceil(Math.max(0,ms)/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
function createCountdownWidget(opts={},visual=false){
  const C=ClassBoardCore,W=ClassBoardWords,V=ClassBoardVisualTime;let d=C.timer(opts.data);const type=visual?'vtimer':'timer';
  const content=`<div class="countdown-content"><div class="timer-visual"><svg class="countdown-ring" viewBox="0 0 220 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><circle class="visual-track" cx="110" cy="110" r="94"/><path class="visual-sector"/><circle class="visual-center" cx="110" cy="110" r="3"/></svg><div class="apple-grid" hidden aria-hidden="true"></div><div class="timer-readout" role="timer" aria-label="残り時間">05:00</div><div class="timer-meter" aria-hidden="true"><span></span></div></div><div class="timer-state-label"></div><div class="countdown-actions"><button class="button primary timer-start-btn">スタート</button><button class="button timer-extend" title="1分延長" aria-label="1分延長">＋1分</button><button class="icon-button timer-reset-btn" title="設定時間に戻す" aria-label="設定時間に戻す"></button></div></div>`;
  const {id,element,body}=WidgetManager.create(type,visual?'ビジュアルタイマー':'タイマー','◷',content,Object.assign({width:388,height:540},opts));
  element.classList.add(visual?'visual-countdown':'numeric-countdown');
  const panel=document.createElement('div');panel.className='timer-settings-panel';
  panel.innerHTML=`<h3 class="tool-settings-title">時間</h3><div class="timer-presets">${[1,3,5,10,15].map(n=>`<button class="timer-preset" data-minutes="${n}">${n}分</button>`).join('')}</div><div class="timer-custom"><label>分 <input class="input timer-minutes" type="number" min="0" max="99" aria-label="タイマーの分"></label><label>秒 <input class="input timer-seconds" type="number" min="0" max="59" aria-label="タイマーの秒"></label><button class="btn timer-apply">設定</button></div>${visual?'<div class="visual-options"><button class="btn visual-dial" aria-pressed="true">まる</button><button class="btn visual-apple" aria-pressed="false">りんご</button><label class="apple-count-label">個数 <input class="input apple-count" type="number" min="1" max="20" aria-label="りんごの数"></label></div>':''}<label class="timer-sound"><input type="checkbox" class="sound-toggle"> 終了音を鳴らす</label>`;
  if(visual){const label=document.createElement('label');label.className='timer-sound';label.innerHTML='<input type="checkbox" class="numbers-toggle"> 残り時間の数字を表示する';panel.append(label);}
  const $=s=>body.querySelector(s),setting=s=>panel.querySelector(s),readout=$('.timer-readout'),sector=$('.visual-sector'),start=$('.timer-start-btn'),stateLabel=$('.timer-state-label'),apples=$('.apple-grid'),min=setting('.timer-minutes'),sec=setting('.timer-seconds'),sound=setting('.sound-toggle');
  $('.timer-extend').textContent=W.text('＋1分','+1ぷん');$('.timer-extend').setAttribute('aria-label',W.text('1分延長','1ぷん ふやす'));
  function settings(){
    min.value=Math.floor(d.total/60000);sec.value=Math.floor(d.total%60000/1000);sound.checked=d.sound;
    panel.querySelectorAll('[data-minutes]').forEach(b=>{const active=Number(b.dataset.minutes)*60000===d.total;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    if(visual){setting('.numbers-toggle').checked=d.showNumbers;element.classList.toggle('numbers-hidden',!d.showNumbers);setting('.apple-count').value=d.apples;setting('.visual-dial').setAttribute('aria-pressed',String(d.mode==='dial'));setting('.visual-apple').setAttribute('aria-pressed',String(d.mode==='apple'));setting('.apple-count-label').hidden=d.mode!=='apple';}
  }
  let renderedStatus=null,renderedTime='',renderedApples=-1,foods=[];
  function render(){
    const left=C.remaining(d),ratio=Math.min(1,left/d.total),time=formatClassTime(left);
    if(time!==renderedTime){readout.textContent=time;renderedTime=time;}
    if(visual)sector.setAttribute('d',V.sector(ratio));else $('.timer-meter span').style.transform=`scaleX(${ratio})`;
    element.classList.toggle('running',d.status==='running');element.classList.toggle('timer-complete',d.status==='done');element.classList.toggle('timer-warning',left>0&&ratio<=.15);
    if(renderedStatus!==d.status){
      const label=d.status==='running'?W.text('一時停止','とめる'):d.status==='paused'?'つづき':d.status==='done'?W.text('もう一度','もういちど'):W.text('スタート','はじめる');
      setClassControl(start,d.status==='running'?'pause':d.status==='done'?'reset':'play',label);start.setAttribute('aria-label',label);
      stateLabel.textContent=d.status==='done'?W.text('時間になりました','おわり'):d.status==='paused'?W.text('一時停止中','とめています'):'';
      stateLabel.dataset.paused=String(d.status==='paused');renderedStatus=d.status;
    }
    if(visual){
      const apple=d.mode==='apple';apples.hidden=!apple;$('.countdown-ring').toggleAttribute('hidden',apple);$('.timer-visual').classList.toggle('apple-mode',apple);
      if(apple){
        if(renderedApples!==d.apples){
          const columns=Math.ceil(Math.sqrt(d.apples));apples.style.setProperty('--apple-columns',columns);apples.style.setProperty('--apple-rows',Math.ceil(d.apples/columns));
          foods=Array.from({length:d.apples},()=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),mask='bite-'+C.id();s.setAttribute('viewBox','0 0 100 100');s.classList.add('food-piece');s.innerHTML=`<defs><mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="white"/><path class="food-cut" fill="black"/></mask></defs><image class="food-ghost" href="assets/timer-apple.png" width="100" height="100"/><image class="food-color" href="assets/timer-apple.png" width="100" height="100" mask="url(#${mask})"/><g class="food-crumb" fill="#db5941"><circle r="2.4"/><circle r="1.6" cx="5" cy="-5"/></g>`;return {element:s,cut:s.querySelector('.food-cut'),crumb:s.querySelector('.food-crumb'),stage:-1};});
          apples.replaceChildren(...foods.map(f=>f.element));renderedApples=d.apples;
        }
        foods.forEach((food,i)=>{const part=V.portion(ratio,i,d.apples),stage=Math.min(24,Math.floor((1-part)*24+1e-7));if(stage===food.stage)return;food.cut.setAttribute('d',V.bitePath(stage));food.element.classList.toggle('eaten',stage===24);if(food.stage>=0&&stage>food.stage&&stage<24&&d.status==='running'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){food.crumb.setAttribute('transform',`translate(${stage/24*84+3} 55)`);food.crumb.animate?.([{opacity:.8,translate:'0 0'},{opacity:0,translate:'3px 15px'}],{duration:380,easing:'ease-out'});}food.stage=stage;});
      }
    }
  }
  function change(fn){WidgetManager.beforeChange();fn();settings();render();WidgetManager.change();}
  start.addEventListener('click',()=>{primeClassBoardAudio();change(()=>{if(d.status==='done')d=C.reset(d);d=d.status==='running'?C.pause(d):C.start(d);});});
  $('.timer-reset-btn').addEventListener('click',()=>change(()=>{d=C.reset(d);}));$('.timer-extend').addEventListener('click',()=>change(()=>{d=C.extend(d,60000);}));
  panel.querySelectorAll('[data-minutes]').forEach(b=>b.addEventListener('click',()=>change(()=>{d=C.setDuration(d,Number(b.dataset.minutes)*60000);})));
  setting('.timer-apply').addEventListener('click',()=>{if(!min.checkValidity()||!sec.checkValidity()||(+min.value===0&&+sec.value===0)){window.ClassBoard?.toast('1秒から99分59秒で設定してください。');return;}change(()=>{d=C.setDuration(d,(+min.value*60 + +sec.value)*1000);});});
  sound.addEventListener('change',()=>{if(sound.checked)primeClassBoardAudio();change(()=>{d.sound=sound.checked;});});
  if(visual){['dial','apple'].forEach(mode=>setting('.visual-'+mode).addEventListener('click',()=>change(()=>{d.mode=mode;})));setting('.apple-count').addEventListener('change',()=>change(()=>{d.apples=Math.round(C.clamp(Number(setting('.apple-count').value),1,20,5));}));setting('.numbers-toggle').addEventListener('change',()=>change(()=>{d.showNumbers=setting('.numbers-toggle').checked;}));}
  const interval=setInterval(()=>{if(d.status==='running'&&C.remaining(d)<=0){d={...d,status:'done',remaining:0,endAt:null};if(d.sound)playChimeAlarm(element);window.ClassBoard?.announce(W.text('タイマーの時間になりました。','じかんに なりました。'));WidgetManager.change();}render();},250);
  setClassControl($('.timer-reset-btn'),'reset');WidgetManager.setSettings(id,panel);WidgetManager.setSerializer(id,()=>d);WidgetManager.setCleanup(id,()=>clearInterval(interval));settings();render();
}
function createTimerWidget(opts){return createCountdownWidget(opts,false);}
