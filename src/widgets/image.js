async function loadClassImage(file){
  if(!file||!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('PNG・JPEG・WebP・GIFの画像を選んでください。');if(file.size>12000000)throw Error('12MB以下の画像を選んでください。');
  const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('画像を読み取れませんでした。'));reader.readAsDataURL(file);});
  if(src.length<=1400000)return {src,alt:file.name||'貼り付けた画像'};
  const img=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('画像を開けませんでした。'));img.src=src;});
  const canvas=document.createElement('canvas'),factor=Math.min(1,1800/Math.max(img.width,img.height));canvas.width=Math.round(img.width*factor);canvas.height=Math.round(img.height*factor);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const compressed=canvas.toDataURL('image/jpeg',.8);if(compressed.length>1800000)throw Error('画像が大きすぎます。小さくしてから追加してください。');return {src:compressed,alt:file.name||'貼り付けた画像'};
}
function createImageWidget(opts={}){
  if(typeof opts==='string')opts={data:{src:opts}};let d=ClassBoardCore.data('image',opts.data);
  const {id,body}=WidgetManager.create('image','画像','▧','<div class="image-content"><button class="image-placeholder edit-only"><span class="image-add-mark" aria-hidden="true">＋</span><strong>画像を追加</strong><span>PNG・JPEG・WebP・GIF</span></button><img class="lesson-image" hidden><div class="image-edit-controls edit-only"><button class="btn image-replace">画像を変更</button><input class="input image-alt" maxlength="160" aria-label="画像の説明" placeholder="画像の説明"></div><input type="file" class="image-file-input" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>',Object.assign({width:440,height:320},opts));
  const input=body.querySelector('.image-file-input'),img=body.querySelector('.lesson-image'),placeholder=body.querySelector('.image-placeholder'),alt=body.querySelector('.image-alt'),controls=body.querySelector('.image-edit-controls');
  function render(){img.hidden=!d.src;placeholder.hidden=!!d.src;controls.hidden=!d.src;if(d.src)img.src=d.src;img.alt=d.alt;alt.value=d.alt;}
  [placeholder,body.querySelector('.image-replace')].forEach(b=>b.onclick=()=>input.click());input.onchange=async()=>{const file=input.files[0];input.value='';if(!file)return;try{const next=await loadClassImage(file);WidgetManager.beforeChange();d=next;render();WidgetManager.change();}catch(error){window.ClassBoard?.toast(error.message);}};
  alt.addEventListener('focus',()=>WidgetManager.beforeChange());alt.addEventListener('input',()=>{d.alt=alt.value;img.alt=d.alt;WidgetManager.change();});WidgetManager.setSerializer(id,()=>d);render();
}
document.addEventListener('paste',async e=>{
  if(document.body.classList.contains('presenting')||document.getElementById('appDialog')?.open)return;
  const file=ClassBoardClipboard.imageFrom(e.clipboardData);
  if(!file){if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;const url=ClassBoardCore.webURL(e.clipboardData?.getData('text/plain'));if(url){e.preventDefault();window.ClassBoard?.addQR(url);}return;}
  e.preventDefault();
  const context=window.ClassBoard?.imagePasteContext();if(!context)return;
  try{const d=await loadClassImage(file);window.ClassBoard?.addImage(d,context);}catch(error){window.ClassBoard?.toast(error.message);}
});
