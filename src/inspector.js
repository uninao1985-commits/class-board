/* A non-modal settings panel keeps the live board available while editing. */
function createCardInspector(options) {
  const C=ClassBoardCore;
  const panel=document.createElement('aside');
  panel.id='cardInspector';panel.className='card-inspector';panel.hidden=true;
  panel.setAttribute('aria-labelledby','inspectorTitle');
  panel.innerHTML='<div class="inspector-header"><h2 id="inspectorTitle"></h2><button class="icon-button" id="inspectorClose" aria-label="設定を閉じる"></button></div><div class="inspector-body" id="inspectorBody"></div>';
  document.querySelector('.workspace').append(panel);
  setClassControl(panel.querySelector('#inspectorClose'),'close');
  const body=panel.querySelector('#inspectorBody');let active=null,returnTo=null;
  const field=id=>panel.querySelector('#'+id);
  function commitInput(){if(panel.contains(document.activeElement))document.activeElement?.blur?.();}
  function close(restoreFocus=true,commit=true){
    if(!active)return;if(commit)commitInput();active=null;panel.hidden=true;document.body.classList.remove('inspector-open');
    if(restoreFocus&&returnTo?.isConnected)returnTo.focus({preventScroll:true});
    options.onLayout();
  }
  function open(id,focus=true){
    const w=WidgetManager.getState().find(w=>w.id===id);if(!w)return;
    if(active===id&&!panel.hidden){if(focus)field('inspectorClose').focus();return;}
    commitInput();body.scrollTop=0;
    active=id;returnTo=document.getElementById(id)?.querySelector('.bg-toggle-btn');
    field('inspectorTitle').textContent=document.getElementById(id).getAttribute('aria-label')+'の設定';
    body.innerHTML='<div id="cardToolSettings" class="card-tool-settings"></div><section class="inspector-section"><h3>カードの背景</h3><div class="card-colors" role="group" aria-label="カードの背景色"></div><div class="card-custom-color"><label>好きな色<input type="color" id="cardColor" aria-label="カードの好きな色"></label><button class="button small" id="transparentCard">透明</button></div></section><details class="position-details"><summary>位置・大きさ</summary><div class="position-fields"><label>横の位置（%）<input class="input" id="cardX" type="number" min="0" max="100" step="0.1"></label><label>縦の位置（%）<input class="input" id="cardY" type="number" min="0" max="100" step="0.1"></label><label>幅（%）<input class="input" id="cardWidth" type="number" min="18.4" max="100" step="0.1"></label><label>高さ（%）<input class="input" id="cardHeight" type="number" min="25.8" max="100" step="0.1"></label></div><label class="inspector-check"><input type="checkbox" id="cardSnap">近づけたときに位置をそろえる</label><p class="inspector-hint">Altを押している間は自由に動かせます。</p></details>';
    field('cardToolSettings').hidden=!WidgetManager.mountSettings(id,field('cardToolSettings'));
    const list=body.querySelector('.card-colors');
    for(const [color,name] of [['#ffffff','ホワイト'],['#eef0ff','ラベンダー'],['#e7f2ff','ブルー'],['#e7f5ed','グリーン'],['#fff3d8','イエロー'],['#ffe8ee','ピンク'],['#283653','ネイビー'],['#1d433b','黒板']]){
      const b=document.createElement('button');b.type='button';b.className='card-swatch';b.dataset.color=color;b.style.background=color;b.setAttribute('aria-label',name);b.title=name;
      b.onclick=()=>{WidgetManager.setOptions(id,{color,bgState:0});refresh();};list.append(b);
    }
    function refresh(){
      const m=WidgetManager.getState().find(w=>w.id===id);if(!m)return;
      list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(m.bgState!==1&&(m.color||'#ffffff')===b.dataset.color)));
      field('cardColor').value=m.color||'#ffffff';
      for(const [name,key,basis] of [['cardX','x',C.WIDTH],['cardY','y',C.HEIGHT],['cardWidth','width',C.WIDTH],['cardHeight','height',C.HEIGHT]])if(document.activeElement!==field(name))field(name).value=Math.round(m[key]/basis*1000)/10;
      field('transparentCard').setAttribute('aria-pressed',String(m.bgState===1));
    }
    field('cardColor').oninput=e=>{WidgetManager.setOptions(id,{color:e.target.value,bgState:0});refresh();};
    field('transparentCard').onclick=()=>{const m=WidgetManager.getState().find(w=>w.id===id);WidgetManager.setOptions(id,{bgState:m.bgState===1?0:1});refresh();};
    for(const [name,key,basis] of [['cardX','x',C.WIDTH],['cardY','y',C.HEIGHT],['cardWidth','width',C.WIDTH],['cardHeight','height',C.HEIGHT]])field(name).onchange=()=>{const value=Number(field(name).value);if(!Number.isFinite(value))return;WidgetManager.setOptions(id,{[key]:value*basis/100});const m=WidgetManager.getState().find(w=>w.id===id);field(name).value=Math.round(m[key]/basis*1000)/10;refresh();};
    field('cardSnap').checked=options.snapEnabled();field('cardSnap').onchange=e=>options.onSnapChange(e.target.checked);
    panel._refresh=refresh;refresh();panel.hidden=false;document.body.classList.add('inspector-open');WidgetManager.select(id);options.onLayout();
    requestAnimationFrame(()=>{if(active===id&&matchMedia('(max-width:760px)').matches)document.getElementById(id)?.scrollIntoView({block:'start',behavior:'auto'});});
    if(focus)field('inspectorClose').focus({preventScroll:true});
  }
  field('inspectorClose').onclick=()=>close();
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
  document.addEventListener('widget-selection',e=>{if(!active)return;if(!e.detail.id)close(false);else if(e.detail.id!==active)open(e.detail.id,false);});
  document.addEventListener('widget-layout',e=>{if(e.detail.id===active)panel._refresh?.();});
  return {open,close};
}
