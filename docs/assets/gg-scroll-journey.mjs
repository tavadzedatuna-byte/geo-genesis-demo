import {follower} from './gg-motion.mjs';
import {buildRoute,positionAt,routeAround,smooth,fullPageTail,turnHeading} from './gg-scroll-geometry.mjs?v=38';
import {handoffPlan,handoffAt,routeAtDistance} from './gg-side-handoff.mjs?v=39';
import {paintSideSurfaces} from './gg-side-surfaces.mjs?v=54';
import studioRegistration from './gg-side-studio-registration.mjs';
const lerp=(a,b,t)=>a+(b-a)*t;
const host=document.querySelector('.gg-inner-journey');
const media=matchMedia('(prefers-reduced-motion: reduce)');
if(host)mount(host);
function mount(host){
 const nodes=[...host.querySelectorAll(':scope > .gg-route-section')];
 const cn=document.createElement('canvas');cn.className='gg-route-canvas';cn.setAttribute('aria-hidden','true');document.body.append(cn);
 const ctx=cn.getContext('2d',{alpha:true});
 const actor=document.createElement('canvas'),layer=actor.getContext('2d',{alpha:true});
 if(!ctx||!layer||nodes.length!==7)return;
 const files=['/geo-genesis-demo/assets/gg-side-studio-down.webp?v=38','/geo-genesis-demo/assets/gg-side-studio-up.webp?v=38'];
 let sprites=[],registration=null,route,plan=[],rows=[],map=null,frameId=0,layoutDirty=true,viewY=scrollY,direction=1,ready=false;
 let width,height,dpr,base=0,lastHeight=0,lastHeading=null,lastAt=0;
 const loc=e=>{const b=e.getBoundingClientRect();return {top:b.top+scrollY,bottom:b.bottom+scrollY,left:b.left,right:b.right,width:b.width,height:b.height};};
 function queue(){if(!frameId)frameId=requestAnimationFrame(draw);}
 function invalid(){layoutDirty=true;queue();}
 function resize(){
   layoutDirty=false;width=document.documentElement.clientWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
   cn.width=Math.round(width*dpr);cn.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   actor.width=actor.height=Math.round(352*dpr);
   const railWidth=Math.min(115,Math.max(72,width*.13));
   const pads={left:railWidth*.52,right:width-railWidth*.52};
   rows=nodes.map(n=>{
     const b=loc(n),inside=n.querySelector('.gg-route-content'),body=loc(inside),css=getComputedStyle(inside);
     return {...b,id:n.dataset.section,side:n.dataset.lane,content:{...body,left:body.left+(parseFloat(css.paddingLeft)||0),right:body.right-(parseFloat(css.paddingRight)||0)}};
   });
   const stage=host.querySelector('.atlas-stage'), hub=stage?.querySelector('.atlas-hub-arrival');
   if(stage){
    const b=loc(stage), m=rows.find(q=>q.id==='offices');
    map={entryY:Math.min(m.bottom-100,Math.max(m.top+130,b.top+70)),exitY:Math.min(m.bottom-30,b.bottom+38),
        hubX:b.left+b.width*(Number(hub?.getAttribute('cx')??255)/1000),
        hubY:b.top+b.height*(Number(hub?.getAttribute('cy')??263)/420),top:m.top,bottom:m.bottom,side:m.side};
   }else map=null;
   lastHeight=document.documentElement.scrollHeight;
   const {end}=fullPageTail(scrollY,height,lastHeight);
   route=buildRoute(routeAround(rows,pads,map,end),width<600?42:76);
   plan=route?handoffPlan(rows,route,width):[];
   base=pads.left;
 }
 function tileState(heading){
   const elevation=(registration?.elevation??48)*Math.PI/180;
   const projection=Math.sin(elevation),deg=heading*180/Math.PI;
   const yaw=Math.atan2(Math.sin(heading)/projection,Math.cos(heading))*180/Math.PI;
   const sign=yaw<0?-1:1,file=sign<0?'up':'down';
   const fraction=Math.abs(yaw)/10,lo=Math.min(18,Math.floor(fraction)),hi=Math.min(18,lo+1);
   return {atlas:sprites[sign<0?1:0],file,lo,hi,t:lo===hi?0:fraction-lo,rotation:(bin)=>{
    const sample=sign*bin*Math.PI/18;
    return (deg-Math.atan2(Math.sin(sample)*projection,Math.cos(sample))*180/Math.PI)*Math.PI/180;
   }};
 }
 function pieceShadow(x,y,r,alpha){
   if(r<=0||alpha<.007)return;
   // Tight contact shadow: keep the spill close to each silhouette.
   ctx.save();ctx.translate(x,y);ctx.scale(.46,.11);
   const g=ctx.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,'rgba(16,47,77,.23)');g.addColorStop(.48,'rgba(16,47,77,.075)');g.addColorStop(1,'rgba(16,47,77,0)');
   ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
 }
 function locateDeck(index,x,y,scale,tile){
   const coords=registration?.anchor[tile.file];
   if(!coords)return {x,y};
   const rot=bin=>{
    const [u,v]=coords[index*19+bin],a=tile.rotation(bin);
    return [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
   };
   const a=rot(tile.lo),b=rot(tile.hi);
   return {x:x+lerp(a[0],b[0],tile.t)*scale,y:y+lerp(a[1],b[1],tile.t)*scale};
 }
 function paintModel(index,x,y,scale,opacity,tile){
   if(opacity<.006||!tile.atlas?.naturalWidth)return;
   const [tw,th]=registration?.tile??[300,234],columns=registration?.columns??8;
   const w=tw*scale,h=th*scale;
   layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,actor.width,actor.height);
   layer.setTransform(dpr,0,0,dpr,actor.width/2,actor.height/2);
   // Only interpolate views of the SAME model. Never blend different silhouettes.
   layer.globalCompositeOperation='lighter';
   function one(bin,weight){
    if(weight<.004)return;
    const n=index*19+bin;
    layer.save();layer.globalAlpha=weight;layer.rotate(tile.rotation(bin));
    layer.drawImage(tile.atlas,(n%columns)*tw,Math.floor(n/columns)*th,tw,th,-w*.5,-h*.5,w,h);layer.restore();
   }
   one(tile.t<.5?tile.lo:tile.hi,1);
   layer.globalCompositeOperation='source-over';
   ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(actor,x-176,y-176,352,352);ctx.restore();
 }
 function cargoAt(x,y,scale,opacity,tile,lift=0){
   if(!registration||opacity<.006)return;
   const deck=locateDeck(4,0,0,scale,tile);
   if(lift>1)pieceShadow(x,y+lift+4,36*scale,opacity*Math.min(.51,lift/49));
   paintModel(4,x-deck.x,y-deck.y,scale,opacity,tile);
 }
 function drawRun(index,x,y,heading,scale,alpha){
   const tile=tileState(heading);
   pieceShadow(x,y+3,108*scale,alpha);
   paintModel(index,x,y,scale,alpha,tile);
   if(registration&&index!==3){
    const c=locateDeck(index,x,y,scale,tile);
    cargoAt(c.x,c.y,scale*registration.scale[index]/registration.scale[4],alpha,tile);
   }
 }
 function drawHandoff(h,heading,scale,opacity,sy){
   const a=routeAtDistance(route,h.one.pos),b=routeAtDistance(route,h.two.pos);
   const view=tileState(heading);
   const pa=locateDeck(h.one.kind,a.x,a.y-sy,scale,view);
   const pb=locateDeck(h.two.kind,b.x,b.y-sy,scale,view);
   const lift=h.lift*(13+scale*18);
   const cx=lerp(pa.x,pb.x,h.carry),cy=lerp(pa.y,pb.y,h.carry)-lift;
   for(const [model,at] of [[h.one,a],[h.two,b]]){
    const alpha=opacity*model.alpha;
    pieceShadow(at.x,at.y-sy+3,108*scale,alpha);
    paintModel(model.kind,at.x,at.y-sy,scale,alpha,view);
   }
   if(registration){
    const cargoRatio=lerp(registration.scale[h.one.kind],registration.scale[h.two.kind],h.carry)/registration.scale[4];
    // An aircraft retains its cargo inside the fuselage. The unit is visible
    // only as it clears or enters that opening, not drawn on top in flight.
    const show=(h.one.kind===3?smooth(h.t/.28):1)*(h.two.kind===3?1-smooth((h.t-.72)/.28):1);
    cargoAt(cx,cy,scale*cargoRatio,opacity*show,view,lift);
   }
 }
 const scrollTrack=follower();
 function draw(at=performance.now()){
   frameId=0;
   // The hero can swap to its responsive fallback without changing the body size.
   // Rebase on the live first section, not its pre-decode document position.
   if(!rows[0]||lastHeight!==document.documentElement.scrollHeight||Math.abs(nodes[0].getBoundingClientRect().top+scrollY-rows[0].top)>1)layoutDirty=true;
   if(layoutDirty)resize();
   ctx.clearRect(0,0,width,height);
   if(media.matches||!route||!ready)return;
   const sy=scrollY, documentY=Math.max(0,Math.min(sy,document.documentElement.scrollHeight-height));
   const limit=Math.max(1,lastHeight-height);
   const tracked=limit*scrollTrack(documentY/limit,at,limit,queue,Math.abs(documentY-viewY)>height*.54);
   const delta=tracked-viewY;
   if(Math.abs(delta)>.22){direction=delta>0?1:-1;viewY=tracked;}
   const {desired}=fullPageTail(tracked,height,lastHeight), {start,samples}=route;
   if(desired<start.y-height*.24){lastHeading=null;return;}
   // No overlay on the actual introduction, even during fallback swaps.
   if(nodes[0].getBoundingClientRect().top>height-48){lastHeading=null;return;}
   const n=positionAt(route,desired,direction), screenY=n.y-sy;
   const dt=lastHeading===null?0:Math.max(8,Math.min(50,at-lastAt));
   const heading=lastHeading===null?n.heading:turnHeading(lastHeading,n.heading,dt);
   lastHeading=heading;lastAt=at;
   const turning=Math.abs(Math.sin((n.heading-heading)*.5))>.007;
   if(turning)queue();
   cn.dataset.heading=heading.toFixed(4);
   cn.dataset.turning=String(turning);
   cn.dataset.y=String(Math.round(screenY));
   const band=rows.find(q=>n.y>=q.top&&n.y<=q.bottom);
   const isMap=band?.id==='offices';
   cn.dataset.phase=isMap?'atlas':band?.id??(n.y>=rows.at(-1).bottom?'footer':'divider');
   cn.dataset.direction=direction===1?'down':'up';
   const heroFade=smooth((desired-start.y+100)/110);
   const handoff=handoffAt(plan,n.dist);
   paintSideSurfaces(ctx,route,sy,height,width<600,{n,direction,handoff});
   const textureScale=Math.min(.76,base*.0116);
   const previous=rows.slice().reverse().find(q=>q.bottom<=n.y);
   const upcoming=rows.find(q=>q.top>=n.y);
   const divider=previous&&upcoming?Math.min(n.y-previous.bottom,upcoming.top-n.y):0;
   const horizontal=Math.abs(Math.cos(heading));
   let zoom=textureScale+.12*smooth(divider/57)*smooth((horizontal-.68)/.30);
   // Use a continuous footprint limit around copy and while turning, not a hard change at each section.
   if(band){
    const clearance=Math.max(band.content.top-n.y,n.y-band.content.bottom,0);
    const nearest=band.side==='left'?band.content.left-n.x:n.x-band.content.right;
    const safety=Math.min(zoom,Math.max(.14,(nearest-6)/(82+29*horizontal)));
    zoom=lerp(safety,zoom,smooth(clearance/72));
   }
   const tightTurn=Math.abs(Math.sin((n.heading-heading)*.5));
   zoom=lerp(zoom,Math.min(zoom,base/109),smooth(tightTurn));
   const tail=smooth((n.y-rows.at(-1).bottom+36)/72);
   zoom=lerp(zoom,Math.min(zoom,base/105),tail);
   cn.dataset.progress=n.p.toFixed(3);
   cn.dataset.vehicle=String(handoff.kind);
   cn.dataset.handoff=handoff.t===null?'travel':String(Math.round(handoff.t*100));
   cn.dataset.transfer=handoff.t===null?'':handoff.one.kind+'-'+handoff.two.kind;
   cn.dataset.studio=registration?'lit':'fallback';
   cn.dataset.surfaceStyle='quiet';
   if(isMap&&map){
    const intro=smooth((n.y-map.top+12)/128),outro=smooth((n.y-map.exitY+83)/85);
    const vy=lerp(screenY,map.hubY-sy,intro*(1-outro));
    ctx.beginPath();ctx.moveTo(n.x,screenY);ctx.lineTo(n.x,vy);
    ctx.strokeStyle='rgba(134,214,247,.60)';ctx.stroke();
    const marker=intro*(1-outro);
    ctx.beginPath();ctx.arc(n.x,vy,3.1+marker*2.2,0,Math.PI*2);ctx.fillStyle='#a6dfef';ctx.fill();
    host.style.setProperty('--atlas-route-arrival',marker.toFixed(3));
   }
   // Never sit on copy, fields or the map: where the lane is too narrow for the
   // vehicle (phones), let it rest on the line and reappear in the open gaps.
   let clear=1;
   if(band){
    const r=150*zoom*.5+6;
    const pen=band.side==='left'?(n.x+r)-band.content.left:band.content.right-(n.x-r);
    const inside=smooth((n.y-band.content.top+r)/(r+24))*smooth((band.content.bottom+r-n.y)/(r+24));
    clear=1-smooth(pen/(r*.7))*inside;
   }
   // One uninterrupted actor, including the map entry, map exit and contact.
   if(handoff.t===null)drawRun(handoff.kind,n.x,screenY,heading,zoom,heroFade*clear);
   else drawHandoff(handoff,heading,lerp(zoom,Math.min(zoom,handoff.cap),handoff.focus),heroFade*clear,sy);
   cn.dataset.clear=clear.toFixed(2);
 }
 // Set layout before measuring; failure leaves the pre-existing editorial layout.
 const load=src=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error(src));i.src=src;});
 const start=(a,b)=>{
   sprites=a;registration=b;ready=true;host.classList.add('gg-route-ready');document.body.classList.add('gg-continuous-route');invalid();
 };
 Promise.all(files.map(load))
  .then(a=>start(a,studioRegistration))
  .catch(error=>{cn.dataset.sideError=error.message;return Promise.all(['/geo-genesis-demo/assets/gg-vehicle-atlas-down.webp','/geo-genesis-demo/assets/gg-vehicle-atlas-up.webp'].map(load)).then(a=>start(a,null)).catch(()=>cn.remove());});
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',invalid,{passive:true});
 document.fonts?.ready.then(invalid);
 host.querySelectorAll('img').forEach(e=>e.addEventListener('load',invalid,{once:true}));
 const liveLayout=new ResizeObserver(invalid);liveLayout.observe(host);
 if(host.parentElement)liveLayout.observe(host.parentElement);
 media.addEventListener?.('change',invalid);
}
