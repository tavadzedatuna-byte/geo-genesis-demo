'use strict';
(() => {
 const main=document.querySelector('main:has(.gg-terminal,.sim-hero)');
 if(!main)return;
 const prefer=matchMedia('(prefers-reduced-motion: reduce)'), entries=[];
 const images=[
  {s:'#about',name:'rail',src:'rail-hd-800.webp',w:800,h:533},
  {s:'#cargo-types',name:'terminal',src:'handoff-yard-960.webp',w:960,h:640},
  {s:'#quote',name:'approach',src:'air-hd-800.webp',w:800,h:533}
 ];
 for(const a of images){
  const section=main.querySelector(a.s),target=section?.querySelector('.section-heading');
  if(!target)continue;
  const frame=document.createElement('figure');
  frame.className='gg-chapter-image';frame.dataset.view=a.name;frame.setAttribute('aria-hidden','true');
  const photo=document.createElement('img');photo.alt='';photo.src='/geo-genesis-demo/assets/'+a.src;photo.width=a.w;photo.height=a.h;photo.loading='lazy';photo.decoding='async';
  frame.append(photo);target.append(frame);section.classList.add('gg-has-visual');
  entries.push({frame,last:999});
 }
 if(!entries.length)return;
 const visible=new Set();
 let ticket=0;
 const cap=(x,min,max)=>Math.max(min,Math.min(max,x));
 function paint(){
  ticket=0;
  if(prefer.matches)return;
  for(const item of entries){
   if(!visible.has(item.frame))continue;
   const b=item.frame.getBoundingClientRect();
   const t=cap((innerHeight*.57-b.top-b.height/2)/(innerHeight*.59),-1,1);
   const px=Math.round(t*Math.min(15,b.height*.085));
   if(px!==item.last){item.last=px;item.frame.style.setProperty('--gg-pan',px+'px');}
  }
 }
 function queue(){if(!ticket)ticket=requestAnimationFrame(paint);}
 if('IntersectionObserver'in window){
  const io=new IntersectionObserver(records=>{
   for(const r of records){if(r.isIntersecting)visible.add(r.target);else visible.delete(r.target);}
   queue();
  },{rootMargin:'90px',threshold:0});
  entries.forEach(x=>io.observe(x.frame));
 }else entries.forEach(x=>visible.add(x.frame));
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 prefer.addEventListener?.('change',queue);
 queue();
})();
