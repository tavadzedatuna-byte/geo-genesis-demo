'use strict';
(() => {
 const section=document.querySelector('#offices'), grid=section?.querySelector('.office-grid');
 const cards=[...(grid?.querySelectorAll('article')||[])];
 if(cards.length!==8)return;
 const lang=document.documentElement.lang;
 const text={
  ka:['ტრანსპორტის ტიპები','ყველა','სახმელეთო','სარკინიგზო','საზღვაო','საჰაერო','თბილისი','საქართველო','სქემატური მარშრუტები','აირჩიეთ ოფისი','კონტრაქტორი ოფისების რუკა','რუკაზე ჩვენება'],
  en:['Transport modes','All','Road','Rail','Sea','Air','Tbilisi','Georgia','Illustrative routes','Select an office','Contractor offices map','Show on map'],
  ru:['Виды перевозок','Все','Авто','Ж/д','Море','Авиа','Тбилиси','Грузия','Схематичные маршруты','Выбрать офис','Карта офисов партнёров','Показать на карте']
 }[lang]||[];
 if(!text.length)return;
 const ns='http://www.w3.org/2000/svg';
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const svg=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const allowedModes=['all','road','rail','sea','air'];
 const data=[
  [49.87,40.41,30,12],[44.515,40.18,-10,34],[37.617,55.755,17,-11],[30.524,50.45,-28,1],
  [28.979,41.008,-12,-7],[116.407,39.904,-9,-15],[76.945,43.238,-16,-14],[27.562,53.904,-18,-18]
 ];
 const hub=[44.793,41.716], harbor=[41.67,42.145];
 const routes=[
  ['road',hub,[43,42.0],[37.0,42.2],data[4]],
  ['road',hub,[44.46,41.13],[44.2,40.8],data[1]],
  ['road',hub,[46.7,41.24],[48.8,41.12],data[0]],
  ['rail',hub,[47.4,41.31],[48.4,40.85],data[0]],
  ['rail',[51.4,43.7],[58.1,46.8],[67.0,44.8],data[6]],
  ['rail',data[6],[87.6,44.0],[100.4,39.9],data[5]],
  ['sea',hub,[43.5,42.12],[42.75,42.12],harbor],
  ['sea',harbor,[37.6,43.8],[31.7,44.2],data[4]],
  ['air',hub,[41.5,50.0],[40.1,54.1],data[2]],
  ['air',hub,[36.6,46.3],[34,51.8],data[3]],
  ['air',hub,[39.1,58.9],[29.4,57.9],data[7]],
  ['air',hub,[65,58.4],[106.5,57.0],data[5]],
 ];
 const x=lon=>32+(lon-20)*9,y=lat=>32+(61-lat)*12;
 const pos=p=>[x(p[0]),y(p[1])], xy=p=>pos(p).map(q=>q.toFixed(1)).join(' ');
 const atlas=make('div','office-atlas');atlas.dataset.mode='all';
 atlas.setAttribute('aria-label',text[10]);
 const filter=make('div','atlas-modes');filter.setAttribute('role','group');filter.setAttribute('aria-label',text[0]);
 const modeButtons=new Map();
 allowedModes.forEach((mode,i)=>{
  const b=make('button','atlas-mode');b.type='button';b.dataset.mode=mode;b.setAttribute('aria-pressed',String(i===0));
  b.append(make('span','',text[i+1]));
  modeButtons.set(mode,b);filter.append(b);
 });
 const stage=make('div','atlas-stage'), picture=make('img','atlas-geography');
 picture.src='/geo-genesis-demo/assets/atlas-geography.svg';picture.alt='';picture.loading='lazy';picture.decoding='async';
 const paths=svg('svg',{class:'atlas-routes',viewBox:'0 0 1000 420',preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'});
 const trace=[];
 const hubArrival=svg('circle',{class:'atlas-hub-arrival',cx:pos(hub)[0],cy:pos(hub)[1],r:22});
 const postFocus=svg('circle',{class:'atlas-terminal-ring',cx:-70,cy:-70,r:9,hidden:'hidden'});
 for(const [mode,a,b,c,d] of routes){
  const route='M '+xy(a)+' C '+xy(b)+' '+xy(c)+' '+xy(d);
  const group=svg('g',{class:'atlas-lane','data-mode':mode});
  const base=svg('path',{d:route,class:'atlas-route-base',pathLength:1});
  const draw=svg('path',{d:route,class:'atlas-route-travel',pathLength:1});
  const dot=svg('circle',{class:'atlas-route-dot',cx:-90,cy:-90,r:3.2});
  const located=(p)=>data.findIndex(d=>Math.abs(p[0]-d[0])<.003&&Math.abs(p[1]-d[1])<.003);
  const ends=[located(a),located(d)].filter(i=>i>=0);
  group.append(base,draw,dot);paths.append(group);trace.push({group,draw,dot,mode,ends,length:0});
 }
 paths.append(hubArrival,postFocus);
 const pointNodes=[];
 const hubPin=make('div','atlas-home');hubPin.append(make('span','atlas-home-label',text[6]));const hp=pos(hub);
 hubPin.style.setProperty('--px',hp[0]/10+'%');hubPin.style.setProperty('--py',hp[1]/4.2+'%');
 hubPin.title=text[6]+', '+text[7];
 const info=make('div','atlas-location');info.setAttribute('role','status');info.setAttribute('aria-live','polite');info.hidden=true;
 info.id='atlas-office-detail';
 const photo=make('img','atlas-city-photo');photo.decoding='async';photo.hidden=true;
 photo.addEventListener('load',()=>{photo.hidden=false;});
 photo.addEventListener('error',()=>{photo.hidden=true;});
 const modeList=make('div','atlas-location-modes');
 const words=make('div','atlas-location-text'), nm=make('strong'), co=make('span');
 words.append(nm,co,modeList);info.append(photo,words);
 const names=[];
 cards.forEach((card,i)=>{
  const name=card.querySelector('h3').textContent.trim(), country=card.querySelector('p').textContent.trim();
  const original=card.querySelector('template[data-atlas-photo]')?.content.querySelector('img');
  names.push({name,country,photoSrc:original?.getAttribute('src')||'',credit:original?.title||'',whole:!!original?.classList.contains('show-whole-photo')});
  const [lng,lat,dx,dy]=data[i], [px,py]=pos([lng,lat]);
  paths.append(svg('path',{d:`M${px} ${py}L${px+dx} ${py+dy}`,class:'atlas-leader'}),svg('circle',{cx:px,cy:py,r:2.25,class:'atlas-city-origin'}));
  const pin=make('button','atlas-pin');pin.type='button';pin.setAttribute('aria-label',name+', '+country);
  pin.setAttribute('aria-pressed','false');
  pin.setAttribute('aria-controls',info.id);
  pin.style.setProperty('--px',(px+dx)/10+'%');pin.style.setProperty('--py',(py+dy)/4.2+'%');
  pin.append(make('span','atlas-pin-label',name));pointNodes.push(pin);
  pin.addEventListener("focus",()=>{if(pin.matches(":focus-visible"))show(i)});
  pin.addEventListener("blur",()=>{if(hovered<0)show(selected)});
  pin.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=i;show(i);}});
  pin.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&hovered===i){hovered=-1;show(selected);}});
  pin.addEventListener('click',()=>{hovered=-1;select(selected===i?-1:i);});
 });
 const bottom=make('div','atlas-bottom');bottom.append(make('span','atlas-caption',text[8]),make('span','atlas-prompt',text[9]));
 stage.append(picture,paths,hubPin,...pointNodes,info);
 // Offices and their links only: no transport-mode filter on this map.
 atlas.append(stage,bottom);
 section.querySelector('.section-heading').after(atlas);
 section.querySelector('.motion-network')?.remove();
 let selected=-1,hovered=-1;
 const serves=(i,k)=>k==='all'||trace.some(t=>t.ends.includes(i)&&t.mode===k);
 function setMode(k){
  mode=k;atlas.dataset.mode=k;
  modeButtons.forEach((n,label)=>n.setAttribute('aria-pressed',String(label===mode)));
 }
 function show(i){
  info.hidden=i<0;
  if(i<0){modeList.replaceChildren();return;}
  info.classList.toggle("atlas-above",parseFloat(pointNodes[i].style.getPropertyValue("--py"))>48);
  const v=names[i];nm.textContent=v.name;co.textContent=v.country;
  if(photo.getAttribute('src')!==v.photoSrc){
   photo.hidden=true;photo.alt=v.name+', '+v.country;photo.title=v.credit;
   if(v.photoSrc)photo.src=v.photoSrc;else photo.removeAttribute('src');
  }
  photo.classList.toggle('atlas-photo-whole',v.whole);
  const active=trace.filter(t=>t.ends.includes(i)&&(mode==='all'||t.mode===mode));
  modeList.replaceChildren();
 }
 function select(i){
  if(i>=names.length||i< -1)return;
  // The last deliberate action takes priority over an incompatible filter.
  if(i>=0&&!serves(i,mode))setMode('all');
  selected=i;
  const active=new Set(trace.filter(t=>t.ends.includes(i)&&(mode==='all'||t.mode===mode)));
  atlas.classList.toggle('atlas-focused',i>=0&&active.size>0);
  atlas.classList.toggle('atlas-city-selected',i>=0);
  trace.forEach(t=>t.group.classList.toggle('atlas-focus-route',active.has(t)));
  if(i>=0){const [cx,cy]=pos(data[i]);postFocus.setAttribute('cx',cx);postFocus.setAttribute('cy',cy);postFocus.removeAttribute('hidden');}
  else postFocus.setAttribute('hidden','hidden');
  pointNodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  show(i);
  queue();
 }
 atlas.addEventListener('keydown',e=>{if(e.key==='Escape'&&(selected>=0||hovered>=0)){hovered=-1;select(-1);}});
 let mode='all',ticket=0,visible=false,lastY=Math.max(0,scrollY);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=t=>Math.max(0,Math.min(1,t));
 function tick(){
  ticket=0;
  const b=stage.getBoundingClientRect();
  const p=clamp((innerHeight*.99-b.top)/(b.height+innerHeight*.50));
  const y=Math.max(0,scrollY);
  if(y!==lastY){stage.dataset.scrollDirection=y>lastY?'down':'up';lastY=y;}
  stage.dataset.scrollProgress=p.toFixed(4);
  for(const [i,t] of trace.entries()){
   const delay=(i%4)*.035;
   // Switching office or mode changes emphasis, never the scroll playhead.
   // Drawing and the moving tip follow the same progress with no end snap.
   const v=reduced.matches?1:clamp((p-delay)/(1-delay));
   t.group.style.setProperty('--atlas-track',v.toFixed(3));
   t.length ||= t.draw.getTotalLength();
   const d=t.draw.getPointAtLength(t.length*v);
   t.dot.setAttribute('cx',d.x);t.dot.setAttribute('cy',d.y);
  }
 }
 const queue=()=>{if(!ticket)ticket=requestAnimationFrame(tick);};
 modeButtons.forEach((b,k)=>b.addEventListener('click',()=>{
  if(k===mode)return;
  setMode(k);
  if(selected>=0)select(serves(selected,k)?selected:-1);else queue();
 }));
 if('IntersectionObserver' in window){
  new IntersectionObserver(list=>{visible=list[0].isIntersecting;if(visible)queue();},{rootMargin:'80px'}).observe(stage);
  const entry=new IntersectionObserver(([item])=>{
   if(item.intersectionRatio<.28)return;
   atlas.classList.add('atlas-arrived');
   entry.disconnect();
  },{threshold:[.28]});
  entry.observe(stage);
 }else{visible=true;atlas.classList.add('atlas-arrived');}
 addEventListener('scroll',()=>{if(visible)queue();},{passive:true});
 addEventListener('resize',queue,{passive:true});reduced.addEventListener?.('change',queue);
 // Keep original content only as a no-JS fallback; the working map owns details.
 grid.hidden=true;
 queue();
})();
