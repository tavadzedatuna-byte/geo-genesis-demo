'use strict';
const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('#main-nav');
function menu(open){toggle?.setAttribute('aria-expanded',String(open));nav?.classList.toggle('is-open',open);}
toggle?.addEventListener('click',()=>menu(toggle.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu(false)));
document.querySelectorAll('.language-link').forEach(a=>a.addEventListener('click',()=>{const target=new URL(a.href,location.href);if(target.origin===location.origin){target.hash=location.hash;a.href=target.href;}}));
const locale=document.querySelector('.language-select');
locale?.addEventListener('change',()=>{const target=new URL(locale.value,location.href);if(target.origin!==location.origin)return;target.hash=location.hash;location.href=target.href;});
function privacy(){if(location.hash==='#privacy'){const el=document.querySelector('#privacy details');if(el)el.open=true;}}
addEventListener('hashchange',privacy);privacy();
const form=document.querySelector('#quote-form'), feedback=document.querySelector('#form-status');
function demoNotice(e){e.preventDefault();if(feedback)feedback.textContent=({ka:'დემოში მოთხოვნა არ იგზავნება.',en:'The preview does not send requests.',ru:'В демоверсии заявки не отправляются.'})[document.documentElement.lang]||'';}
form?.addEventListener('submit',demoNotice);
document.querySelector('#email-fallback')?.addEventListener('click',demoNotice);
const hero=document.querySelector('.hero'), sea=document.querySelector('#services'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0;
function update(){
 frame=0;
 if(reduced.matches||!hero)return;
 const r=hero.getBoundingClientRect(), p=Math.max(0,Math.min(1,-r.top/Math.max(r.height,1)));
 hero.style.setProperty('--gg-shift',p*120+'px');hero.style.setProperty('--gg-copy',-p*46+'px');
 if(sea){const v=sea.getBoundingClientRect(), q=Math.max(0,Math.min(1,(innerHeight-v.top)/(innerHeight+v.height)));sea.style.setProperty('--gg-shift',((q-.5)*80)+'px');}
}
function queue(){if(!frame)frame=requestAnimationFrame(update);}
if(hero){addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduced.addEventListener?.('change',queue);queue();}

/* Five coherent shots. Every vehicle has its own position and stays
 * separate from the photographic plate. Native scrolling is never intercepted. */
(function sceneReel(){
 const root=document.querySelector('.hero'), stage=root?.querySelector('.gg-stage');
 const valley=stage?.querySelector('.gg-valley'), truck=stage?.querySelector('.gg-truck img');
 if(!stage||!valley||!truck)return;
 const actors={};
 for(const key of ['sea','rail','air']){
  const node=stage.querySelector('[data-journey="'+key+'"]');
  if(!node)return;
  actors[key]={plate:node.querySelector('.gg-plate'),sprite:node.querySelector('.gg-actor img')};
 }
 const pref=matchMedia('(prefers-reduced-motion: reduce)'), stops=[...stage.querySelectorAll('.gg-scene-index i')];
 const clean=x=>Math.max(0,Math.min(1,x));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{const p=clean((x-a)/(b-a));return p*p*(3-2*p);};
 const meta=new Map(), transfer=stage.querySelector('.gg-transfer');
 const transfers=[[.228,.373,'road','sea'],[.469,.62,'sea','rail'],[.715,.866,'rail','air']];
 function pickup(p,w,h){
  const base=w<681?.70:.71, actorWidth=Math.min(w*.46,520), cargoHeight=Math.max(22,Math.min(w*.042,49));
  const loadPoint={road:.69,sea:.67,rail:.60,air:.55};
  const deckY=mode=>{
   const aspect=mode==='road'?1/3:meta.get(mode).aspect;
   const size=mode==='sea'?Math.min(w*.73,850):actorWidth;
   const actorHeight=Math.min(size*aspect,h*(mode==='sea'?.19:w<681?.12:.15)*1.38);
   const line=mode==='sea'?.643:base;
   return line-(actorHeight*loadPoint[mode]+cargoHeight*.96)/h;
  };
  const i=transfers.findIndex(([a,b])=>p>=a&&p<=b);
  if(i<0)return {i:0,t:0,x:0,y:0,alpha:0,rig:0,deck:.54,sway:0,departure:0,engaged:0,lift:0};
  const [a,b,from,to]=transfers[i], t=clean((p-a)/(b-a));
  const cross=smooth(.27,.70,t), departure=.30*smooth(.91,1,t);
  const engaged=smooth(.035,.13,t)*(1-smooth(.87,.96,t));
  const deck=lerp(deckY(from),deckY(to),cross);
  const lift=smooth(.13,.34,t)*(1-smooth(.64,.87,t));
  const cargoX=lerp(.25,.75,cross)+departure;
  const sway=Math.sin(cross*Math.PI*1.45)*lift*(i===2?1.7:2.7);
  return {i:i+1,t,deck,x:cargoX,y:deck-.127*lift,alpha:smooth(0,.135,t)*(1-smooth(.89,1,t)),rig:1-smooth(.87,.98,t),sway,departure,engaged,lift};
 }

 let ticket=0,ready=false;
 function renderReel(){
  ticket=0;
  const works=ready&&!pref.matches;
  root.classList.toggle('gg-ready',works);
  if(!works)return;
  const s=stage.getBoundingClientRect(), h=s.height,w=s.width;
  if(!h||!w)return;
  const span=Math.max(1,root.clientHeight-stage.clientHeight), anchor=parseFloat(getComputedStyle(stage).top)||0;
  const p=clean((anchor-root.getBoundingClientRect().top)/span);
  const compact=w<650, first=clean(p/.322), travel=clean(first/.90);
  const approach=smooth(0,.34,p), roadScale=1.018+.07*approach;
  const zoom=Math.max(w/1536,h/1024)*roadScale, imageHeight=1024*zoom, imageTop=(h-imageHeight)/2+h*.015*approach;
  const rawHeight=imageHeight/roadScale, rawTop=(h-rawHeight)/2;
  const lane=imageTop+imageHeight*.773, firstRail=rawTop+rawHeight*.762, lastRail=rawTop+rawHeight*.793;
  const truckW=Math.min(w*(compact?.64:.37),515)*(0.90+travel*.08), truckH=truckW/3;
  const shipT=clean((p-.347)/.202), trainT=clean((p-.59)/.192), planeT=clean((p-.834)/.166);
  const seaCut=smooth(.29,.384,p), railCut=smooth(.527,.628,p), skyCut=smooth(.776,.866,p);
  const sw=lerp(.0,1,skyCut); // Transition sweeps upward with the climb.
  const shipWidth=Math.min(w*(compact?.70:.49),690);
  const trainWidth=Math.min(w*(compact?.90:.66),890);
  const planeWidth=Math.min(w*(compact?.78:.46),640)*lerp(.83,1.055,planeT);
  const spriteHeight=(key,width)=>width*meta.get(key).aspect;
  const plateY=(key,point)=>{
   const {width,height}=meta.get(key), size=Math.max(w/width,h/height)*1.014, scaled=height*size;
   return (h-scaled)*.5+scaled*point;
  };
  const seaY=plateY('sea',.61)-spriteHeight('sea',shipWidth)*.80;
  const railY=plateY('rail',.792)-spriteHeight('rail',trainWidth)*.985 + h*.013*trainT;
  const airY=h*lerp(.67,.235,planeT)-spriteHeight('air',planeWidth)*.45;
  const phase=(a,b,c,d)=>smooth(a,b,p)*(1-smooth(c,d,p));
  const handoff=skyCut>0&&skyCut<1?0:railCut, k=pickup(p,w,h);
  if(transfer&&transfer.dataset.step!==String(k.i))transfer.dataset.step=String(k.i);
  const v={
   '--gg-handoff-alpha':k.alpha,'--gg-cargo-x':k.x*100+'%','--gg-cargo-y':k.y*100+'%',
   '--gg-rig-size':Math.max(0,k.y-.215)*100+'%','--gg-rig-opacity':k.rig,
   '--gg-uld':k.i===3?smooth(.55,.75,k.t):0,
   '--gg-cargo-turn':k.sway+'deg','--gg-cargo-contact':1-k.lift,
   '--gg-cargo-deck':(k.deck*100).toFixed(2)+'%', '--gg-spreader':k.engaged,
   '--gg-terminal-zoom':(1.024+k.t*.046).toFixed(4),
   '--gg-terminal-x':(-1.0+2.0*k.t).toFixed(3)+'%',
   '--gg-lamp-sweep':(k.t*160-45).toFixed(2)+'%',
   '--gg-loader-top':(k.y*100).toFixed(2)+'%',
   '--gg-target-move':(k.departure+.085*(1-smooth(.015,.22,k.t)))*w+'px',
   '--gg-source-move':(-.105*(1-smooth(0,.15,k.t))-.18*smooth(.27,.65,k.t))*w+'px',
   '--gg-poster-scale':1.01,'--gg-bridge':1,
   '--gg-approach':roadScale,'--gg-road-pan':(-2.5*approach).toFixed(3)+'%',
   '--gg-road-dolly':(h*.015*approach).toFixed(3)+'px',
   '--gg-haze-pan':(-8+approach*17).toFixed(3)+'%',
   '--gg-rail-dolly':(h*.013*trainT).toFixed(3)+'px',
   '--gg-rail-parallax':(-1.7*trainT).toFixed(3)+'%',
   '--gg-wave-lift':(Math.sin(shipT*10)*h*.0022).toFixed(3)+'px',
   '--gg-wave-heel':(Math.sin(shipT*12)*.52).toFixed(3)+'deg',
   '--gg-jet-bank':(-3.4 - Math.sin(planeT*Math.PI)*3.1).toFixed(3)+'deg',
   '--gg-railtop':firstRail+'px','--gg-railbottom':lastRail+'px',
   '--gg-truck-width':truckW+'px','--gg-truck-x':(-.25+1.19*travel)*w+'px','--gg-truck-y':lane-truckH*.897+'px',
   '--gg-sea-alpha':smooth(.29,.343,p),'--gg-sea-clip':(1-seaCut)*100+'%',
   '--gg-rail-active':railCut>0?1:0,'--gg-rail-clip':(1-railCut)*100+'%',
   '--gg-air-alpha':skyCut>0?1:0,'--gg-air-clip':(1-sw)*100+'%',
   '--gg-cut-x':(100*(1-handoff)).toFixed(3)+'%','--gg-cut-alpha':Math.sin(handoff*Math.PI)*.54,
   '--gg-ship-width':shipWidth+'px','--gg-ship-x':lerp(-shipWidth*.90,w*.83,shipT)+'px','--gg-ship-y':seaY+'px',
   '--gg-train-width':trainWidth+'px','--gg-train-x':lerp(-trainWidth*.81,w*.82,trainT)+'px','--gg-train-y':railY+'px',
   '--gg-plane-width':planeWidth+'px','--gg-plane-x':lerp(-planeWidth*.83,w*.96-planeWidth*.83,planeT)+'px','--gg-plane-y':airY+'px',
   '--gg-label-road':(1-smooth(.228,.268,p))*(1-k.alpha),'--gg-label-sea':phase(.342,.385,.469,.508)*(1-k.alpha),'--gg-label-rail':phase(.596,.635,.715,.755)*(1-k.alpha),
   '--gg-label-air':smooth(.838,.884,p)*(1-k.alpha),
   '--gg-title-shift':(-22*smooth(.10,.34,p)).toFixed(2)+'px','--gg-title-visible':1-smooth(.13,.31,p)
  };
  for(const [k,n] of Object.entries(v))stage.style.setProperty(k,n);
  if(stage.dispatchEvent&&typeof CustomEvent==='function')stage.dispatchEvent(new CustomEvent('gg:film-frame',{detail:{p,w,h,sea:seaCut>0&&railCut<.995,air:skyCut>0,obscured:k.alpha>.96}}));
  const beats=[0,.12,.315,.55,.779,1];
  stops.forEach((n,i)=>n.style.setProperty('--gg-mark',clean((p-beats[i])/(beats[i+1]-beats[i])+.04)*100+'%'));
 }
 function tick(){if(!ticket)ticket=requestAnimationFrame(renderReel);}
 let started=false;
 function loadReel(){
  if(started||pref.matches)return;
  started=true;
  const required=[valley,truck,...Object.values(actors).flatMap(v=>[v.plate,v.sprite])];
  const loaded=img=>img.complete&&img.naturalWidth?Promise.resolve():img.decode();
  Promise.all(required.map(loaded)).then(()=>{
   for(const [key,{plate,sprite}] of Object.entries(actors)){
    meta.set(key,{width:plate.naturalWidth,height:plate.naturalHeight,aspect:sprite.naturalHeight/sprite.naturalWidth});
   }
   ready=true;tick();
  }).catch(()=>{ready=false;tick();});
 }
 addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick,{passive:true});
 pref.addEventListener?.('change',()=>{loadReel();tick();});
 loadReel();
})();
