'use strict';
/* The watercolor and clouds are reframed photographic textures. Near water
 * moves faster than the horizon; in the sky only the cloud deck drifts. */
(() => {
 const stage=document.querySelector('.gg-stage');
 if(!stage)return;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.createElement('canvas');
 canvas.className='gg-surface-fx';canvas.setAttribute('aria-hidden','true');
 const scene={sea:stage.querySelector('[data-journey="sea"]'),air:stage.querySelector('[data-journey="air"]')};
 let ctx=null,frame=null,ticket=0,last=0,disabled=false,active='';
 const paint=(name,img,cw,ch,t,p)=>{
  const iw=img.naturalWidth,ih=img.naturalHeight;
  const scale=Math.max(cw/iw,ch/ih)*1.047;
  const sw=cw/scale,sh=ch/scale,sx=(iw-sw)/2,sy=(ih-sh)/2;
  ctx.drawImage(img,sx,sy,sw,sh,0,0,cw,ch);
  const isSea=name==='sea', from=isSea?.275:.55;
  const floor=Math.floor(ch*from), bandCt=isSea?46:28, step=(ch-floor)/bandCt;
  for(let i=0;i<bandCt;i++){
   const y=floor+i*step,q=(y/ch-from)/(1-from), depth=q*q;
   const w1=Math.sin(q*15-t*2.1),w2=Math.sin(q*38-t*3.2), w3=Math.sin(q*72-t*5.2);
   const offset=(isSea?(.54*w1+.29*w2+.17*w3)*.015:(p*.11+Math.sin(t*.36)*.10)*.039)*sw*depth;
   const yOffset=(isSea?(.7*w1+.3*w2)*.008:Math.sin(t*.27+q)*.007)*sh*depth;
   const xx=Math.max(0,Math.min(iw-sw,sx+offset)), yy=Math.max(0,Math.min(ih-(step+1.5)/scale,sy+y/scale+yOffset));
   ctx.drawImage(img,xx,yy,sw,(step+1.5)/scale,0,y,cw,step+1.5);
  }
  if(isSea){
   const light=ctx.createLinearGradient(0,floor,0,ch);
   light.addColorStop(0,'rgba(160,199,210,0)');
   light.addColorStop(1,'rgba(157,197,208,'+(0.016+Math.sin(t*1.05)*.009)+')');
   ctx.fillStyle=light;ctx.fillRect(0,floor,cw,ch-floor);
  }
 };
 function hide(){if(active)canvas.classList.remove('gg-surface-live');active='';}
 function draw(now){
  ticket=0;
  const name=frame?.air?'air':frame?.sea?'sea':'';
  const rect=stage.getBoundingClientRect();
  if(media.matches||disabled||!name||document.hidden||rect.bottom<=0||rect.top>=innerHeight||frame.obscured){hide();return;}
  if(now-last<43&&active===name){queue();return;}
  last=now;
  try{
   ctx ||= canvas.getContext('2d',{alpha:false,desynchronized:true});
   if(!ctx){disabled=true;return;}
   const img=scene[name]?.querySelector('.gg-plate');
   if(!img?.naturalWidth){queue();return;}
   if(name!==active){hide();scene[name].prepend(canvas);active=name;}
   const {w,h,p}=frame, factor=Math.min(.93,980/Math.max(w,h));
   const cw=Math.max(2,Math.round(w*factor)),ch=Math.max(2,Math.round(h*factor));
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;ctx.imageSmoothingQuality='high';}
   paint(name,img,cw,ch,now/1000 + p*39,p);
   canvas.classList.add('gg-surface-live');queue();
  }catch{disabled=true;hide();}
 }
 const queue=()=>{if(!media.matches&&!disabled&&!ticket)ticket=requestAnimationFrame(draw);};
 stage.addEventListener('gg:film-frame',e=>{frame=e.detail;queue();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else if(frame)queue();});
 media.addEventListener?.('change',()=>media.matches?hide():queue());
})();
