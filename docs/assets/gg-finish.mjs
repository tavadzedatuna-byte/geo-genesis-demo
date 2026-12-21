// Keep the approved artwork's exact raster registration and remove only its white matte.
export function mark(image,paint=false){
 const canvas=document.createElement('canvas');
 const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0);
 const bitmap=ctx.getImageData(0,0,w,h),d=bitmap.data;
 for(let i=0;i<d.length;i+=4){
  const v=255-Math.min(d[i],d[i+1],d[i+2]),a=Math.max(0,Math.min(1,(v-9)/96));
  if(!a){d[i+3]=0;continue}
  for(let k=0;k<3;k++){
   const ink=Math.max(0,255-(255-d[i+k])/a);
   // A light ink treatment keeps the dark wordmark legible on navy corrugations.
   d[i+k]=paint?(ink*.36+[149,159,168][k]):ink;
  }
  d[i+3]*=a;
 }
 ctx.putImageData(bitmap,0,0);return canvas;
}
export function bindHeader(){
 const home=document.querySelector('#home.gg-terminal'),menu=document.querySelector('.gg-route-nav');
 if(!home||!menu)return;
 const film=home.querySelector('[data-reel-window]'),button=menu.querySelector('.menu-toggle');
 let last=null;
 function position(){
  // Swap the existing dock into the header at the end of the pinned film.
  // Release the existing header on the final frame, independently of the
  // following section's layout. Header anchor links land on this same boundary.
  const inside=home.getBoundingClientRect().bottom<=film.getBoundingClientRect().height+.5;
  if(inside===last)return;
  last=inside;
  if(button?.getAttribute('aria-expanded')==='true')button.click();
  document.body.toggleAttribute('data-gg-reading',inside);
 }
 // Cross-dissolve the last part of the film into the page: About rises from
 // below while the sky fades, instead of a hard cut on the release frame.
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let fadeFrame=0;
 function fade(){
  fadeFrame=0;
  const h=film.getBoundingClientRect().height,left=home.getBoundingClientRect().bottom-h;
  const t=reduced.matches?1:Math.max(0,Math.min(1,(left-h*.3)/Math.max(160,h*.6)));
  const o=t*t*(3-2*t);
  // The scene, shading and captions dissolve; the logo bar stays until the
  // page header takes over, so the top of the screen is never empty.
  if(o>=.999){home.removeAttribute('data-gg-fading');home.style.removeProperty('--gg-fade');home.style.removeProperty('--gg-fade-ui');}
  else{home.setAttribute('data-gg-fading','');home.style.setProperty('--gg-fade',o.toFixed(3));home.style.setProperty('--gg-fade-ui',Math.max(0,(o-.82)/.18).toFixed(3));}
 }
 const queueFade=()=>{if(!fadeFrame)fadeFrame=requestAnimationFrame(fade);};
 addEventListener('scroll',position,{passive:true});addEventListener('resize',position);
 addEventListener('pageshow',position);
 addEventListener('scroll',queueFade,{passive:true});addEventListener('resize',queueFade);addEventListener('pageshow',queueFade);queueFade();
 // An in-page link to a section after the film must not stop while the
 // pinned film still covers it: land no earlier than the release boundary.
 let landing=0,timers=[];
 function land(){
  if(!landing)return;
  const id=location.hash.slice(1),target=id&&id!=='home'&&id!=='main'&&document.getElementById(id);
  if(!target||home.contains(target)||!(home.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING))return;
  const homeEnd=home.getBoundingClientRect().bottom+scrollY;
  const boundary=Math.ceil(homeEnd-film.getBoundingClientRect().height+1);
  const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
  const top=Math.max(boundary,Math.round(target.getBoundingClientRect().top+scrollY-margin));
  if(Math.abs(scrollY-top)>2)scrollTo({top,behavior:'instant'});
 }
 const stop=()=>{landing=0;timers.forEach(clearTimeout);timers=[];};
 const settleLanding=(waits)=>{stop();landing=1;requestAnimationFrame(()=>requestAnimationFrame(land));timers=waits.map(t=>setTimeout(land,t));timers.push(setTimeout(stop,waits.at(-1)+50));};
 for(const type of ['wheel','touchstart','keydown'])addEventListener(type,stop,{passive:true});
 addEventListener('hashchange',()=>settleLanding([350,900]));
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href*="#"]');if(a&&a.hash&&a.pathname===location.pathname)setTimeout(()=>settleLanding([350,900]),0);});
 if(location.hash)settleLanding([900,2200,4300]);
 new ResizeObserver(position).observe(home);position();
 const artwork=home.querySelector('.gg-intro img');
 function ready(){
  const url=mark(artwork).toDataURL('image/png');
  for(const img of [artwork,menu.querySelector('.brand img')])if(img)img.src=url;
 }
 if(artwork.complete&&artwork.naturalWidth)ready();else artwork.addEventListener('load',ready,{once:true});
}
export function frameFreight(lens,z,flight,aspect,yaw){
 const p=z.p,s=(a,b)=>{const t=Math.min(1,Math.max(0,(p-a)/(b-a)));return t*t*(3-2*t)};
 const weight=(a,b,c,d)=>s(a,b)*(1-s(c,d));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const {eyes,target}=lens;
 const gantry=weight(.173,.202,.308,.35)+weight(.449,.483,.585,.616)+weight(.704,.723,.781,.811);
 const sea=weight(.184,.24,.543,.59),air=s(.78,.841),rail=weight(.565,.60,.708,.739);
 // Keep the sightline between the uprights, with the load clear of the crossbar.
 const track=weight(.191,.207,.31,.329)+weight(.477,.487,.578,.593)+weight(.719,.734,.78,.8);
 const aim=[...target];
 aim[0]=lerp(aim[0],z.box[0],track*.95);
 aim[1]=lerp(aim[1],4.5,gantry*.62);
 aim[0]=lerp(aim[0],z.rx+5.3*Math.cos(yaw),rail*.83);
 aim[2]=lerp(aim[2],5-315-5.3*Math.sin(yaw),rail*.83);
 const loading=weight(.782,.825,.91,.953);
 const center=[flight[0],flight[1]+4.2,flight[2]];
 for(let i=0;i<3;i++)aim[i]=lerp(aim[i],center[i],air*.85);
 aim[0]-=loading*2.7;
 const vec=eyes.map((x,i)=>x-target[i]);
 vec[0]*=1-.96*track;
 vec[1]=lerp(vec[1],7.2,gantry*.78);
 vec[1]=lerp(vec[1],13,loading*.68);
 const dist=Math.hypot(...vec);
 const half=Math.tan(lens.fov*Math.PI/360);
 // Portrait screens: crop the far ends of long hulls a little instead of shrinking
 // the whole scene into the top third of a phone.
 const width=aspect<1?Math.max(.28,aspect)**.62:aspect;
 // Sphere fits include the prow, tail and wings throughout turns.
 const required=Math.max(weight(.067,.118,.179,.21)*(12.5/(width*half)+4),gantry*(18.6/(width*half)+6),sea*(24.9/(width*half)+6),
 rail*(15.5/(width*half)+4),air*(23.6/(width*half)+9),air*(12/half+10));
 const len=Math.max(dist*(1-.24*z.openSea),required);
 lens.eyes=vec.map((x,i)=>aim[i]+x*len/dist);lens.target=aim;
}
