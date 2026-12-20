'use strict';
(() => {
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=n=>Math.max(0,Math.min(1,n));
 const html=document.documentElement;
 const make=(tag,cls)=>{const t=document.createElement(tag);t.className=cls;t.setAttribute('aria-hidden','true');return t;};
 function diagram(target,cls,points,nodes,viewBox='0 0 960 230'){
  const ns='http://www.w3.org/2000/svg';
  const el=(name,props)=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);return n;};
  const svg=el('svg',{class:cls,viewBox,preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'});
  const trail=el('path',{d:points,class:'motion-trail',pathLength:'1'});
  const line=el('path',{d:points,class:'motion-draw',pathLength:'1'});
  svg.append(trail,line);
  nodes.forEach(([cx,cy],i)=>svg.append(el('circle',{cx,cy,r:4,class:'motion-node','data-node':i})));
  const tracer=el('circle',{cx:0,cy:0,r:5,class:'motion-tracer'});
  svg.append(tracer);target.append(svg);
  let length=0;
  return {
   svg,
   draw(p){
    svg.style.setProperty('--draw',p.toFixed(3));
    if(media.matches)return;
    length ||= line.getTotalLength();
    const point=line.getPointAtLength(p*length);
    tracer.setAttribute('cx',point.x);tracer.setAttribute('cy',point.y);
   }
  };
 }
 const scenes=[];
 const frame=(node,paint)=>{if(node)scenes.push({node,paint});};
 const section=(selector)=>document.querySelector(selector);
 const about=section('#about');
 if(about)frame(about,p=>about.style.setProperty('--chapter-draw',p));
 const cargo=section('#cargo-types');
 if(cargo)frame(cargo,p=>cargo.style.setProperty('--chapter-draw',p));
 const service=section('#services');
 if(service){
  const d=diagram(service,'motion-service','M 18 181 C 112 182 142 186 219 146 S 353 71 449 97 S 600 168 705 105 Q 821 36 944 51',[[18,181],[449,97],[705,105],[944,51]]);
  frame(service,p=>d.draw(p));
 }
 const office=section('#offices');
 if(office){
  const pts=[[30,157],[143,104],[255,127],[376,51],[496,95],[618,62],[748,128],[930,64]];
  const head=office.querySelector('.section-heading');
  const ribbon=make('div','motion-network');head.after(ribbon);
  const d=diagram(ribbon,'motion-network-svg','M30 157 C83 157 94 104 143 104 S203 127 255 127 S323 51 376 51 S447 95 496 95 S569 62 618 62 S694 128 748 128 S858 64 930 64',pts);
  const cards=[...office.querySelectorAll('.office-grid article')];
  const dots=[...d.svg.querySelectorAll('.motion-node')];
  cards.forEach((card,i)=>{
   const photo=card.querySelector('.office-photo');
   if(photo){const viewport=make('div','motion-office-window');viewport.removeAttribute('aria-hidden');photo.before(viewport);viewport.append(photo);}
   const select=(on)=>{card.classList.toggle('is-inspected',on);dots[i]?.classList.toggle('is-inspected',on);};
   card.addEventListener('pointerenter',()=>select(true));card.addEventListener('pointerleave',()=>select(false));
  });
  frame(ribbon,p=>d.draw(p));
 }
 const form=section('#quote-form');
 if(form){
  const d=diagram(form,'motion-form-route','M 0 22 H 325 C 405 22 413 53 467 53 C 521 53 529 22 609 22 H 960',[[36,22],[467,53],[924,22]],'0 0 960 64');
  let p=.42;
  frame(form,t=>{p=t;d.draw(form.matches(':focus-within')?Math.max(.83,p):p);});
  form.addEventListener('focusin',()=>d.draw(Math.max(.83,p)));form.addEventListener('focusout',()=>requestAnimationFrame(()=>d.draw(form.matches(':focus-within')?Math.max(.83,p):p)));
 }
 const cover=section('.resource-wrap>h1');
 if(cover){
  const declared=cover.dataset.motionCover;
  const variant=/^(about|contact|privacy|terms)$/.test(declared||'')?declared:(location.pathname.match(/\/(about|contact|privacy|terms)(?:\.html)?\/?$/)||[])[1]||'about';
  const variants={
   about:['M 6 164 C 110 164 178 190 297 124 S 456 77 525 86 S 750 113 954 40',[[297,124],[525,86],[954,40]]],
   contact:['M 2 172 L 325 172 Q 382 172 407 139 L 475 74 Q 512 39 554 39 L 956 39',[[325,172],[475,74],[956,39]]],
   privacy:['M 2 177 C 180 177 214 117 346 117 S 575 167 669 107 S 805 76 954 50',[[346,117],[669,107],[954,50]]],
   terms:['M 2 177 H 280 Q 314 177 340 151 L 441 70 Q 463 47 499 47 H 954',[[280,177],[499,47],[954,47]]]
  };
  cover.dataset.motionCover=variant;
  const [route,nodes]=variants[variant];
  const d=diagram(cover,'motion-cover-route',route,nodes);
  d.draw(1);
  cover.classList.add('motion-cover-ready');
 }
 for(const group of ['.service-cards','.cargo-grid','.benefits-grid','.office-grid','.contact-list']){
  const el=section(group);if(el)[...el.children].forEach((item,i)=>item.style.setProperty('--chapter-delay',Math.min(i%4,3)*40+'ms'));
 }
 const reveal=[...document.querySelectorAll('main .section-heading, #about .about-copy, .service-cards>* , .cargo-grid>article, .benefits-grid>article, .office-grid>article, .contact-list>div, .consultation, .resource-wrap>p, .resource-wrap>ul, .resource-wrap>nav')];
 if('IntersectionObserver' in window){
  const eye=new IntersectionObserver(entries=>{
   for(const entry of entries){
    const {target,isIntersecting}=entry;
    if(!isIntersecting)continue;
    eye.unobserve(target);
    if(!media.matches&&!target.matches(':focus-within'))target.classList.add('chapter-arrival');
   }
  },{threshold:0.13});
  reveal.forEach(node=>{if(node.getBoundingClientRect().top>=innerHeight*.87)eye.observe(node);});
 }
 let raf=0;
 const render=()=>{
  raf=0;
  if(media.matches)return;
  for(const {node,paint} of scenes){
   const b=node.getBoundingClientRect();
   if(b.bottom < -120 || b.top > innerHeight+120)continue;
   paint(clamp((innerHeight*.89-b.top)/(Math.min(b.height,innerHeight)*.79+innerHeight*.30)));
  }
  const doc=html.scrollHeight-innerHeight;
  html.style.setProperty('--site-travel',doc>0?clamp(scrollY/doc):0);
 };
 const queue=()=>{if(!media.matches&&!raf)raf=requestAnimationFrame(render);};
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 addEventListener('pageshow',queue);
 media.addEventListener?.('change',queue);
 queue();
})();
