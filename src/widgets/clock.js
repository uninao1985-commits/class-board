/* The face uses fixed SVG coordinates; resizing only changes its viewport. */
function createClockWidget(opts) {
  opts = opts || {};
  const saved=ClassBoardCore.data('clock',opts.data),W=ClassBoardWords;let showAnswer=saved.showAnswer,answerRevealed=false,palette=saved.palette,colors={...saved.colors},mode=saved.mode,edu=saved.edu,showDate=saved.showDate,fontScale=saved.fontScale;
  const content = document.createElement('div');
  content.className = 'clock-content';
  content.innerHTML='<div class="clock-main"><div class="analog-clock-container" role="img"></div><div class="clock-digital-below"><div class="clock-answer-slot"><div class="clock-display"></div><span class="clock-measure" aria-hidden="true"></span><button class="clock-answer-btn button" hidden>こたえ</button></div><div class="clock-key" aria-hidden="true"><span class="hour-key"><i></i>じ</span><span class="minute-key"><i></i>ふん</span></div></div></div><div class="clock-date-line"></div>';
  const settingsNode = document.createElement('div');
  settingsNode.className = 'widget-settings clock-settings';
  settingsNode.innerHTML='<div class="clock-view-settings"><div class="clock-setting-label">表示<div class="clock-mode-group" role="group" aria-label="時計の表示"><button class="clock-mode-option" data-mode="both">両方</button><button class="clock-mode-option" data-mode="analog">文字盤</button><button class="clock-mode-option" data-mode="digital">数字</button></div></div><div class="clock-setting-row"><label class="inspector-check"><input type="checkbox" class="clock-date-toggle">日付を表示</label><button class="btn btn-sm btn-secondary clock-format-btn">24時間</button></div><label class="clock-size-label">数字の大きさ<output class="clock-size-value"></output><input class="clock-size" type="range" min="60" max="140" step="5" aria-label="時計の数字の大きさ"></label><div class="sw-size-ends"><span>小さく</span><button type="button" class="button small clock-size-reset">標準に戻す</button><span>大きく</span></div><button class="btn btn-sm btn-secondary clock-type-btn">学習用の目盛り</button><label class="clock-answer-setting"><input type="checkbox" class="clock-show-answer">答えをいつも表示</label></div>';

  const { id, element, body } = WidgetManager.create('clock', '時計', '🕐', content, Object.assign({ width: 320, height: 340 }, opts));
  const analogContainer = body.querySelector('.analog-clock-container');
  const display = body.querySelector('.clock-display');
  const dateLine = body.querySelector('.clock-date-line'),answerBtn=body.querySelector('.clock-answer-btn'),answerToggle=settingsNode.querySelector('.clock-show-answer');answerToggle.checked=showAnswer;
  const typeBtn = settingsNode.querySelector('.clock-type-btn');
  const dateToggle=settingsNode.querySelector('.clock-date-toggle'),sizeInput=settingsNode.querySelector('.clock-size'),sizeValue=settingsNode.querySelector('.clock-size-value'),slot=body.querySelector('.clock-answer-slot'),measure=body.querySelector('.clock-measure');
  const formatBtn = settingsNode.querySelector('.clock-format-btn');

  let is24h = saved.is24h;
  let renderedFace = null;
  let hands = null;
  const size = 220;
  const cx = size / 2, cy = size / 2;
  const r = size * 0.42;
  const toRad = degrees => degrees * Math.PI / 180;

  const appearance=document.createElement('div');appearance.className='clock-appearance';
  appearance.innerHTML='<h3>時計の配色</h3><div class="clock-palettes" role="group" aria-label="時計の配色"></div><details class="clock-custom"><summary>好きな色に調整</summary><div class="clock-custom-fields"></div><p class="clock-contrast-note" hidden></p></details>';
  settingsNode.append(appearance);
  const paletteGrid=appearance.querySelector('.clock-palettes'),customFields=appearance.querySelector('.clock-custom-fields'),contrastNote=appearance.querySelector('.clock-contrast-note');
  const paint=()=>({...ClassBoardCore.CLOCK_PALETTES[palette],...Object.fromEntries(Object.entries(colors).filter(([,value])=>value))});
  const luminance=hex=>{const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return r*.2126+g*.7152+b*.0722;};
  function syncAppearance(){
    const p=paint();for(const key of ['face','hour','minute','text'])content.style.setProperty('--clock-'+key,p[key]);
    // The digital readout sits on the card, independently of the round dial.
    const ink=luminance(p.text);
    content.style.setProperty('--clock-text-light',1.05/(ink+.05)>=4.5?p.text:'#34405b');
    content.style.setProperty('--clock-text-dark',(ink+.05)/.05>=4.5?p.text:'#ffffff');
    paletteGrid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===palette&&!Object.values(colors).some(Boolean))));
    customFields.querySelectorAll('input').forEach(input=>input.value=p[input.dataset.color]);
    const bg=luminance(p.face);contrastNote.hidden=!['hour','minute','text'].some(key=>{const fg=luminance(p[key]);return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)<4.5;});
    contrastNote.textContent='文字盤と数字の明暗の差が小さくなっています。';renderedFace=null;renderFace();update();
  }
  for(const [key,p] of Object.entries(ClassBoardCore.CLOCK_PALETTES)){
    const button=document.createElement('button');button.type='button';button.className='clock-palette';button.dataset.palette=key;
    button.innerHTML='<span class="clock-palette-swatch" aria-hidden="true"></span><span></span>';button.lastElementChild.textContent=p.name;
    const swatch=button.firstElementChild;swatch.style.background=p.face;swatch.style.setProperty('--sample-hour',p.hour);swatch.style.setProperty('--sample-minute',p.minute);
    button.onclick=()=>{WidgetManager.beforeChange();palette=key;colors={face:null,hour:null,minute:null,text:null};syncAppearance();WidgetManager.change();};paletteGrid.append(button);
  }
  for(const [key,label] of [['face','文字盤'],['hour','短い針・時'],['minute','長い針・分'],['text','デジタルの数字']]){
    const field=document.createElement('label');field.dataset.color=key;field.textContent=label;const input=document.createElement('input');input.type='color';input.dataset.color=key;input.setAttribute('aria-label','時計の'+label+'の色');
    input.oninput=()=>{WidgetManager.beforeChange();colors[key]=input.value;syncAppearance();WidgetManager.change();};field.append(input);customFields.append(field);
  }

  function renderFace() {
    if (mode === 'digital') return;
    const isEdu = edu;
    if (renderedFace === isEdu) return;
    renderedFace = isEdu;

    const p=paint(),dark=luminance(p.face)<.179;
    const faceColor = p.face;
    const borderColor = dark?'#a6b4c9':'#8996a9';
    const borderWidth = size * 0.015;
    const numColor = isEdu?p.hour:p.text;
    const tickColor = dark?'#b8c6d9':'#69778b';
    const hourHandColor = p.hour;
    const minHandColor = p.minute;

    // 時間の数字
    let numbers = '';
    const numR = isEdu ? r * 0.70 : r * 0.76;
    const numSize = size * 0.08;
    for (let i = 1; i <= 12; i++) {
      const a = i * 30 - 90;
      const nx = cx + numR * Math.cos(toRad(a));
      const ny = cy + numR * Math.sin(toRad(a));
      numbers += `<text x="${nx}" y="${ny}" text-anchor="middle" dominant-baseline="central"
        font-size="${numSize}" font-weight="500" fill="${numColor}"
        font-family="'BIZ UDPGothic','Inter',sans-serif">${i}</text>`;
    }

    // 知育モードは分の数字を文字盤の外側に配置する。
    let minuteNumbers = '';
    if (isEdu) {
      for (let i = 0; i < 12; i++) {
        const minVal = i * 5;
        const a = i * 30 - 90;
        const mr = r * 1.15; // 外側に配置（円の外）
        const mx = cx + mr * Math.cos(toRad(a));
        const my = cy + mr * Math.sin(toRad(a));
        const mSize = size * 0.055;
        minuteNumbers += `<text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="central"
          font-size="${mSize}" font-weight="700" fill="${p.minute}"
          font-family="'BIZ UDPGothic',sans-serif">${minVal}</text>`;
      }
    }

    // 目盛り
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const a = i * 6 - 90;
      const isH = i % 5 === 0;
      const innerR = isH ? r * 0.90 : r * 0.94;
      const outerR = r * 0.98;
      const x1 = cx + innerR * Math.cos(toRad(a));
      const y1 = cy + innerR * Math.sin(toRad(a));
      const x2 = cx + outerR * Math.cos(toRad(a));
      const y2 = cy + outerR * Math.sin(toRad(a));
      const sw = isH ? size * 0.008 : size * 0.003;
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${tickColor}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }

    const hourW = size * 0.022;
    const minW = size * 0.012;
    const secW = size * 0.006;

    // viewBoxを少し大きくして外側の分数字も描画
    const viewSize = isEdu ? size * 1.22 : size;
    const offset = isEdu ? (viewSize - size) / 2 : 0;

    analogContainer.innerHTML = `
      <svg class="analog-clock" viewBox="${-offset} ${-offset} ${viewSize} ${viewSize}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        ${isEdu?`<circle cx="${cx}" cy="${cy}" r="${r*1.29}" fill="${faceColor}"/>`:''}
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${faceColor}" stroke="${borderColor}" stroke-width="${borderWidth}"/>
        ${ticks}
        ${minuteNumbers}
        ${numbers}
        <line class="clock-hour-hand" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="${hourHandColor}" stroke-width="${hourW}" stroke-linecap="round"/>
        <line class="clock-minute-hand" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="${minHandColor}" stroke-width="${minW}" stroke-linecap="round"/>
        <line class="clock-second-hand" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="${p.text}" stroke-width="${secW}" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="${size * 0.014}" fill="${hourHandColor}"/>
        <circle cx="${cx}" cy="${cy}" r="${size * 0.006}" fill="${p.face}"/>
      </svg>
    `;
    hands = [
      analogContainer.querySelector('.clock-hour-hand'),
      analogContainer.querySelector('.clock-minute-hand'),
      analogContainer.querySelector('.clock-second-hand')
    ];
  }

  function updateHands(now) {
    if (mode === 'digital' || !hands) return;
    const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds();
    const angles = [(h + m / 60) * 30 - 90, (m + s / 60) * 6 - 90, s * 6 - 90];
    const lengths = [r * 0.55, r * 0.78, r * 0.85];
    hands.forEach((hand, i) => {
      hand.setAttribute('x2', cx + lengths[i] * Math.cos(toRad(angles[i])));
      hand.setAttribute('y2', cy + lengths[i] * Math.sin(toRad(angles[i])));
    });
  }

  function updateDigital(now) {
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    let timeText;

    if (edu && mode!=='digital') {
      const h12 = h % 12 || 12;
      timeText = Number(m)===0?W.text(`${h12}時 ちょうど`,`${h12}じ ちょうど`):W.text(`${h12}時 ${Number(m)}分`,`${h12}じ ${Number(m)}${W.minuteSuffix(Number(m))}`);
    } else {
      let suffix = '';
      if (!is24h) { suffix = h >= 12 ? ' PM' : ' AM'; h = h % 12 || 12; }
      timeText = `${String(h).padStart(2, '0')}:${m}${suffix}`;
    }
    if (display.textContent !== timeText) display.textContent = timeText;
    analogContainer.setAttribute('aria-label',edu&&!showAnswer?'学習用の時計':'時計 '+timeText);
    const dateText = W.date(now);
    if (dateLine.textContent !== dateText) dateLine.textContent = dateText;
  }

  function update() {
    const now = new Date();
    updateHands(now);
    updateDigital(now);
  }

  function fitDigits(){
    if(mode==='analog')return;const w=slot.clientWidth,h=slot.clientHeight;if(!w||!h)return;
    const samples=edu&&mode!=='digital'?(W.easy()?['12じ ちょうど','12じ 59ふん']:['12時 ちょうど','12時 59分']):[is24h?'88:88':'88:88 PM'];
    let width=0,height=0;for(const sample of samples){measure.textContent=sample;width=Math.max(width,measure.scrollWidth);height=Math.max(height,measure.scrollHeight*2-measure.clientHeight);}
    display.style.fontSize=Math.max(1,100*Math.min(w/Math.max(1,width),h/Math.max(1,height))*.70*fontScale/100)+'px';
  }
  function revealState(){const hidden=edu&&mode==='both'&&!showAnswer&&!answerRevealed;display.classList.toggle('answer-covered',hidden);answerBtn.hidden=!hidden;}
  answerBtn.onclick=()=>{answerRevealed=true;revealState();};
  answerToggle.onchange=()=>{WidgetManager.beforeChange();showAnswer=answerToggle.checked;answerRevealed=false;revealState();WidgetManager.change();};
  function syncSettings(){
    settingsNode.dataset.mode=mode;settingsNode.dataset.edu=String(edu);
    content.dataset.mode=mode;content.dataset.edu=String(edu&&mode!=='digital');content.dataset.hourFormat=is24h?'24':'12';content.dataset.date=String(showDate);
    analogContainer.hidden=mode==='digital';dateLine.hidden=!showDate;
    settingsNode.querySelectorAll('.clock-mode-option').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    dateToggle.checked=showDate;sizeInput.value=fontScale;sizeValue.textContent=fontScale+'%';sizeInput.disabled=mode==='analog';settingsNode.querySelector('.clock-size-reset').disabled=mode==='analog';
    formatBtn.textContent=is24h?'24時間':'12時間';formatBtn.disabled=edu&&mode!=='digital';
    typeBtn.textContent='学習用の目盛り';typeBtn.setAttribute('aria-pressed',String(edu));typeBtn.disabled=mode==='digital';
    answerToggle.disabled=!edu||mode!=='both';revealState();renderFace();update();fitDigits();
  }
  typeBtn.onclick=()=>{WidgetManager.beforeChange();edu=!edu;syncSettings();WidgetManager.change();};
  settingsNode.querySelectorAll('.clock-mode-option').forEach(button=>button.onclick=()=>{WidgetManager.beforeChange();mode=button.dataset.mode;syncSettings();WidgetManager.change();});
  dateToggle.onchange=()=>{WidgetManager.beforeChange();showDate=dateToggle.checked;syncSettings();WidgetManager.change();};
  formatBtn.onclick=()=>{WidgetManager.beforeChange();is24h=!is24h;syncSettings();WidgetManager.change();};
  function setSize(value){WidgetManager.beforeChange();fontScale=ClassBoardCore.clamp(Number(value),60,140,100);syncSettings();WidgetManager.change();}
  sizeInput.oninput=()=>setSize(sizeInput.value);settingsNode.querySelector('.clock-size-reset').onclick=()=>setSize(100);
  const observer=new ResizeObserver(fitDigits);observer.observe(slot);element.addEventListener('widget-resize',fitDigits);
  document.fonts?.ready.then(()=>{if(element.isConnected)fitDigits();});

  syncAppearance();syncSettings();
  const interval = setInterval(update, 1000);
  WidgetManager.setSettings(id, settingsNode);
  WidgetManager.setSerializer(id,()=>({mode,edu,is24h,showAnswer,showDate,fontScale,palette,colors}));
  WidgetManager.setCleanup(id,()=>{clearInterval(interval);observer.disconnect();});
}
