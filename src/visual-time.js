/* Deterministic time geometry: no animation clock can change the remaining time. */
(function(root){
  const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
  function sector(ratio){const p=clamp(ratio);if(p<=0)return '';if(p>=1)return 'M110 16A94 94 0 1 1 110 204A94 94 0 1 1 110 16Z';const angle=p*Math.PI*2-Math.PI/2,x=110+94*Math.cos(angle),y=110+94*Math.sin(angle);return `M110 110L110 16A94 94 0 ${p>.5?1:0} 1 ${x} ${y}Z`;}
  function portion(ratio,index,count){return clamp(clamp(ratio)*count-(count-1-index));}
  function bitePath(stage){if(stage<=0)return '';if(stage>=24)return 'M0 0H100V100H0Z';const x=stage/24*84-6;let d=`M0 0H${x}`;for(let y=0;y<100;y+=20)d+=`C${x+12} ${y} ${x+12} ${y+20} ${x} ${y+20}`;return d+'H0Z';}
  const api={sector,portion,bitePath};root.ClassBoardVisualTime=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
