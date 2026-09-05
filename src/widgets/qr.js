/* QR modules retain a square shape and a four-module white quiet zone. */
function createClassQR(url){
  const qr=qrcodegen.QrCode.encodeText(url,qrcodegen.QrCode.Ecc.MEDIUM),size=qr.size+8;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',`0 0 ${size} ${size}`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.setAttribute('role','img');svg.setAttribute('aria-label','URLを開くQRコード');svg.setAttribute('class','lesson-qr');
  let path='';for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.getModule(x,y))path+=`M${x+4} ${y+4}h1v1h-1z`;
  svg.innerHTML=`<rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#111827" shape-rendering="crispEdges"/>`;
  return svg;
}
function createClassQRForm(value,onSubmit,submitLabel='ボードに追加'){
  const form=document.createElement('form');form.className='qr-form';
  const fieldId='qr-url-'+ClassBoardCore.id(),errorId=fieldId+'-error';
  form.innerHTML=`<label class="dialog-field" for="${fieldId}">みんなに渡すURL</label><div class="qr-url-row"><input id="${fieldId}" class="input qr-url" type="url" placeholder="https://…" required autocomplete="off" spellcheck="false" aria-describedby="${errorId}"><button type="button" class="button qr-paste">貼り付け</button></div><p id="${errorId}" class="qr-error" role="status" hidden></p><div class="qr-preview" hidden></div><div class="dialog-actions"><button class="button primary qr-submit" type="submit"></button></div>`;
  const input=form.querySelector('.qr-url'),error=form.querySelector('.qr-error'),preview=form.querySelector('.qr-preview'),submit=form.querySelector('.qr-submit'),paste=form.querySelector('.qr-paste');
  input.value=value;submit.textContent=submitLabel;let readyURL='',readyCode=null;
  function showError(message){error.textContent=message;error.hidden=!message;input.setAttribute('aria-invalid',String(!!message));}
  function refresh(report=false){
    const url=ClassBoardCore.webURL(input.value);readyURL='';readyCode=null;preview.replaceChildren();preview.hidden=true;submit.disabled=true;
    if(!url){showError(input.value.trim().length>2048?'URLが長すぎます。短い共有用URLを使ってください。':report||input.value.trim()?'https:// または http:// から始まるURLを貼り付けてください。':'');return false;}
    try{const code=createClassQR(url);readyURL=url;readyCode=code;preview.append(code);preview.hidden=false;submit.disabled=false;showError('');return true;}
    catch{showError('URLが長すぎます。短い共有用URLを使ってください。');return false;}
  }
  input.addEventListener('input',()=>refresh());
  paste.onclick=async()=>{
    if(!navigator.clipboard?.readText){showError('URLの欄にCtrl+V（Macは⌘V）で貼り付けてください。');input.focus();return;}
    const before=input.value;paste.disabled=true;
    try{const text=await navigator.clipboard.readText();if(!form.isConnected||input.value!==before)return;input.value=text;refresh(true);input.focus();}
    catch{if(form.isConnected){showError('URLの欄にCtrl+V（Macは⌘V）で貼り付けてください。');input.focus();}}
    finally{paste.disabled=false;}
  };
  form.onsubmit=e=>{e.preventDefault();if(!refresh(true)){input.focus();return;}onSubmit(readyURL,readyCode);};
  refresh();return form;
}
function createQRWidget(opts={}){
  let d=ClassBoardCore.data('qr',opts.data);
  const content=document.createElement('div');content.className='qr-content';
  content.innerHTML='<div class="qr-symbol"></div><a class="qr-destination" target="_blank" rel="noopener noreferrer"></a><button class="button qr-empty edit-only" hidden>URLを設定</button>';
  const {id,element}=WidgetManager.create('qr','QRコード','▦',content,Object.assign({width:360,height:400},opts));
  const symbol=content.querySelector('.qr-symbol'),link=content.querySelector('.qr-destination'),empty=content.querySelector('.qr-empty');
  function render(){
    symbol.replaceChildren();symbol.hidden=!d.url;link.hidden=!d.url;empty.hidden=!!d.url;
    if(d.url){symbol.append(createClassQR(d.url));link.href=d.url;link.textContent=new URL(d.url).hostname;link.title=d.url;link.setAttribute('aria-label','リンクを開く：'+d.url);}
  }
  const form=createClassQRForm(d.url,url=>{if(!element.isConnected||document.body.classList.contains('presenting'))return;WidgetManager.beforeChange();d={url};render();WidgetManager.change();window.ClassBoard?.toast('QRコードを変更しました。');},'変更する');
  empty.onclick=()=>window.ClassBoard?.configureCard(id);
  WidgetManager.setSettings(id,form);WidgetManager.setSerializer(id,()=>d);render();
}
