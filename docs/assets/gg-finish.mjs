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
 // Film to page in one scroll motion: the last frame slides up and About
 // follows directly under its lower edge (no cut, no empty frame, no jump).
 // The logo bar stays in place; shading and captions leave first.
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const next=document.querySelector('.gg-inner-journey')||home.nextElementSibling;
 const intro=home.querySelector('.gg-intro');
 const canvas=film.querySelector(':scope>canvas');
 if(!film.querySelector('.gg-seam')){const seam=document.createElement('div');seam.className='gg-seam';seam.setAttribute('aria-hidden','true');film.append(seam);}
 let fadeFrame=0;
 function fade(){
  fadeFrame=0;
  const h=film.offsetHeight;
  const top=next?next.getBoundingClientRect().top:h;
  const shift=reduced.matches?0:Math.max(0,Math.min(h,h-top));
  // The last ~110px hand the logo bar over to the compact page header.
  const bar=parseFloat(getComputedStyle(document.body).getPropertyValue('--bar'))||62;
  const lateFrom=h-bar-110,late=!reduced.matches&&shift>lateFrom&&home.getBoundingClientRect().bottom>h+.5;
  if(late){const a=Math.min(1,(shift-lateFrom)/110);home.setAttribute('data-gg-late','');const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};document.body.style.setProperty('--gg-dock',sm((a-.4)/.6).toFixed(3));document.body.style.setProperty('--gg-intro-out',sm(a/.45).toFixed(3));document.body.toggleAttribute('data-gg-reading',true);}
  else if(home.hasAttribute('data-gg-late')){home.removeAttribute('data-gg-late');document.body.style.removeProperty('--gg-dock');document.body.style.removeProperty('--gg-intro-out');document.body.toggleAttribute('data-gg-reading',home.getBoundingClientRect().bottom<=h+.5);}
  if(shift<=0){home.removeAttribute('data-gg-fading');film.style.removeProperty('translate');intro?.style.removeProperty('translate');canvas&&canvas.style.removeProperty('translate');home.style.removeProperty('--gg-fade-ui');home.style.removeProperty('--gg-seam');document.body.style.removeProperty('--gg-nav-out');return;}
  home.setAttribute('data-gg-fading','');
  film.style.translate='0 '+(-shift).toFixed(1)+'px';
  intro&&(intro.style.translate='0 '+shift.toFixed(1)+'px');
  // Half-speed parallax keeps the aircraft inside the shrinking frame.
  canvas&&(canvas.style.translate='0 '+(shift*.62).toFixed(1)+'px');
  const u=Math.min(1,shift/Math.max(80,h*.28));
  home.style.setProperty('--gg-fade-ui',(1-u*u*(3-2*u)).toFixed(3));
  document.body.style.setProperty('--gg-nav-out',(1-u*u*(3-2*u)).toFixed(3));
  home.style.setProperty('--gg-seam',Math.min(1,shift/Math.max(60,h*.12)).toFixed(3));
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
