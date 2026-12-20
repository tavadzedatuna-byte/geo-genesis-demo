/* Geo Genesis: logo opening. Full-screen lockup, then a diagonal reveal of the film.
   Never blocks the page: no pointer capture, skipped on deep links, back/forward,
   reduced motion and any early input; shorter on a repeat visit in the same session. */
(()=>{
 const html=document.documentElement;
 const nav=performance.getEntriesByType?.('navigation')[0]?.type;
 if((location.hash&&location.hash!=='#home')||nav==='back_forward'||scrollY>2)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let repeat=false;
 try{repeat=sessionStorage.getItem('gg-opening')==='1';sessionStorage.setItem('gg-opening','1');}catch{}
 const T=repeat?{arrows:260,word:420,hold:120,wipe:520}:{arrows:620,word:640,hold:260,wipe:760};
 const style=document.createElement('style');
 style.textContent=`
 .gg-opening{position:fixed;inset:0;z-index:2147483000;pointer-events:none;display:grid;place-items:center;
  background:#ffffff;clip-path:polygon(0 0,100% 0,100% 100%,-40% 100%);will-change:clip-path}
 .gg-opening img{width:min(64vw,440px);height:auto;display:block;will-change:clip-path,transform,opacity}
 .gg-opening.out{transition:clip-path ${T.wipe}ms cubic-bezier(.7,0,.2,1);clip-path:polygon(140% 0,140% 0,140% 100%,100% 100%)}
 .gg-opening.out img{transition:transform ${T.wipe}ms cubic-bezier(.6,0,.2,1),opacity ${Math.round(T.wipe*.7)}ms ease;transform:translate3d(-6vw,-2vh,0) scale(.86);opacity:0}
 html.gg-opening-on body{overflow-anchor:none}`;
 const layer=document.createElement('div');layer.className='gg-opening';layer.setAttribute('aria-hidden','true');
 const logo=new Image();logo.alt='';logo.decoding='sync';logo.src='/geo-genesis-demo/assets/logo.webp';
 // Arrows first (left ~38% of the lockup), then the wordmark.
 logo.style.clipPath='inset(0 100% 0 0)';
 layer.append(logo);
 const mount=()=>{(document.body||html).append(layer);html.classList.add('gg-opening-on');};
 if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});
 document.head.append(style);
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 // Advance by capped frame steps, so a busy first second (3D start-up) never skips the reveal.
 let t=0,last=0,done=false,raf=0;
 function frame(now){
  if(done)return;
   t+=last?Math.min(34,now-last):0;last=now;
  const a=Math.min(1,t/T.arrows),w=Math.min(1,Math.max(0,(t-T.arrows*.55)/T.word));
  const right=100-(62*ease(a))-(38*ease(w));
  logo.style.clipPath=`inset(0 ${right.toFixed(2)}% 0 0)`;
  logo.style.transform=`translate3d(${((1-ease(w))*1.2).toFixed(3)}vw,0,0)`;
  if(t>=T.arrows*.55+T.word+T.hold)finish();else raf=requestAnimationFrame(frame);
 }
 function finish(){
  if(done)return;done=true;cancelAnimationFrame(raf);
  logo.style.clipPath='inset(0 0 0 0)';
  requestAnimationFrame(()=>layer.classList.add('out'));
  setTimeout(()=>{layer.remove();style.remove();html.classList.remove('gg-opening-on');},T.wipe+80);
 }
 // Any early input: get out of the way at once.
 const skip=()=>finish();
 for(const type of ['wheel','touchstart','keydown','pointerdown'])addEventListener(type,skip,{capture:true,passive:true,once:true});
 addEventListener('scroll',()=>{if(scrollY>4)skip();},{passive:true});
 const go=()=>requestAnimationFrame(frame);
 if(logo.complete&&logo.naturalWidth)go();
 else{logo.addEventListener('load',go,{once:true});logo.addEventListener('error',()=>{layer.remove();style.remove();html.classList.remove('gg-opening-on');},{once:true});}
 // Safety: never stay longer than 5 s.
 setTimeout(finish,5000);
})();
