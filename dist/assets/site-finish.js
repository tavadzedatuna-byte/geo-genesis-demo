'use strict';
/* Keep content stable. Only image detail in the four transport frames follows the scroll. */
(() => {
 const frames=[...document.querySelectorAll('.transport-grid .transport-photo-frame')];
 if(!frames.length||!('IntersectionObserver' in window))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), showing=new Set();
 let ticking=false;
 const update=()=>{
  ticking=false;
  if(reduced.matches)return;
  const windowHeight=window.innerHeight;
  for(const el of showing){
   const b=el.getBoundingClientRect();
   const travel=Math.max(0,Math.min(1,(windowHeight-b.top)/Math.max(1,windowHeight+b.height)));
   el.style.setProperty('--gg-detail-shift',((travel-.5)*Math.min(19,b.height*.095)).toFixed(2)+'px');
  }
 };
 const queue=()=>{if(ticking||!showing.size||reduced.matches)return;ticking=true;requestAnimationFrame(update);};
 const eye=new IntersectionObserver(list=>{for(const e of list){e.isIntersecting?showing.add(e.target):showing.delete(e.target);e.target.classList.toggle('gg-detail-on',e.isIntersecting);}queue();},{rootMargin:'40px'});
 frames.forEach(el=>eye.observe(el));
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduced.addEventListener?.('change',queue);
})();

/* Deep links keep their destination when the opening scene finishes decoding. */
(() => {
 const key=location.hash;
 if(!/^#[a-z-]+$/.test(key)||['#home','#main'].includes(key))return;
 const hero=document.querySelector('.hero'), target=document.getElementById(key.slice(1));
 if(!hero||!target)return;
 let obs;
 const settle=()=>{
  if(!hero.classList.contains('gg-ready'))return;
  obs?.disconnect();
  if(location.hash===key)requestAnimationFrame(()=>target.scrollIntoView({behavior:'instant',block:'start'}));
 };
 obs=new MutationObserver(settle);
 obs.observe(hero,{attributes:true,attributeFilter:['class']});settle();
 setTimeout(()=>obs.disconnect(),4200);
})();
