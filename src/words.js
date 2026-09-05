/* Only authored interface text is adapted. Teacher-entered content is never converted. */
(function(root){
  const easy=()=>root.document?.body?.dataset.reading==='easy';
  const text=(standard,simple)=>easy()?simple:standard;
  const days=['にち','げつ','か','すい','もく','きん','ど'];
  const minuteSuffix=m=>m!==0&&[0,1,3,4,6,8].includes(m%10)?'ぷん':'ふん';
  const dateFormatter=new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric',weekday:'short'});
  const date=now=>easy()?`${now.getMonth()+1}/${now.getDate()}（${days[now.getDay()]}ようび）`:dateFormatter.format(now);
  const titles={clock:'とけい',timer:'タイマー',vtimer:'みえるタイマー',stopwatch:'ストップウォッチ',calendar:'カレンダー',text:'ことば',randomizer:'えらぶ',image:'がぞう',sound:'おと',activity:'かつどう・こえ'};
  const api={easy,text,days,minuteSuffix,date,title:(type,normal)=>easy()?(titles[type]||normal):normal};
  root.ClassBoardWords=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
