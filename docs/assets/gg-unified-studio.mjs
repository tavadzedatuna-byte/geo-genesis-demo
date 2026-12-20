import reg from './gg-side-studio-registration.mjs';
import {follower} from './gg-motion.mjs?v=50';
import {advanceFacing} from './air-finale.js?v=36';

const clamp=p=>Math.max(0,Math.min(1,p));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=p=>{const x=clamp(p);return x*x*(3-2*x)};
const range=(a,b,p)=>ease((p-a)/(b-a));
const cut=[0,.19,.32,.46,.59,.72,.87,1];
const media={rear:'journey-arrival',turn:'gg-side-studio-down',road:'truck-profile',ship:'reel-ship',rail:'reel-train',air:'reel-plane',box:'journey-container',pallet:'journey-pmc-pallet',logo:'logo'};
const scenes=[0,1,2,3,4,5,6];
export function studioPose(p){
 p=clamp(p);
 const scene=scenes.find(i=>p<cut[i+1])??6;
 const t=clamp((p-cut[scene])/(cut[scene+1]-cut[scene]));
 const lift=range(.21,.37,t)*(1-range(.63,.79,t));
 const travel=range(.32,.68,t);
 const hatch=scene===5?range(.72,.96,t):Number(scene===6);
 return {scene,t,lift,travel,hatch};
}

export function mountStudio(section,onAssetError){
 const host=section.querySelector('[data-reel-window]'), base=host?.querySelector('canvas');
 if(!host||!base)return false;
 const layer=document.createElement('canvas'),c=layer.getContext('2d',{alpha:false});
 if(!c)return false;
 layer.className='gg-unified-canvas';layer.setAttribute('aria-hidden','true');
 const label=host.querySelector('[data-reel-label]'),reset=host.querySelector('.gg-world-controls button');
 const labels=JSON.parse(section.dataset.labels||'[]');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const images={};
 // Prepare the colour treatment once instead of filtering full-resolution images on every tick.
 function prepare(im,key){
  const filter={box:'saturate(.65) brightness(1.13)',logo:'grayscale(1) invert(1) contrast(1.5) brightness(2)' }[key];
  if(!filter)return;
  const plate=document.createElement('canvas');plate.width=im.width;plate.height=im.height;
  const g=plate.getContext('2d');
  if(!g||!('filter' in g))return;
  g.filter=filter;g.drawImage(im,0,0);images[key]=plate;
 }
 let rev=0,lastKey='',frame=0,lastAt=0,lastY=0,facing=0,direction=false,visible=true,failed=false;
 const track=follower();
 function queue(){if(!failed&&!frame)frame=requestAnimationFrame(draw)}
 for(const [key,src] of Object.entries(media)){
  const im=images[key]=new Image();im.decoding='async';
  im.onload=()=>{prepare(im,key);rev++;queue()};im.onerror=()=>{if(!failed){failed=true;onAssetError?.()}};im.src='/geo-genesis-demo/assets/'+src+'.webp'+(key==='turn'?'?v=38':'');
 }
 function paint(kind,x,y,width,mirror,opacity=1,angle=0,withBox=true,hatch=1){
  const im=images[kind];if(!im?.naturalWidth||opacity<=.001)return;
  const h=width*im.naturalHeight/im.naturalWidth;
  const bottom=kind==='road'?.892:1;
  c.save();c.globalAlpha=opacity;c.translate(x,y);if(angle)c.rotate(angle);c.scale(mirror,1);c.translate(-width*.5,-h*bottom);
  if(kind==='road'){
   c.save();c.beginPath();c.rect(width*.805,0,width*.195,h);c.rect(0,h*.686,width*.805,h*.314);c.clip();
   c.drawImage(im,0,0,width,h);c.restore();
   if(withBox)box(width*.410,h*.688,width*.786,h*.525,mirror);
   for(const [u,v] of [[100,143],[143,143],[185,143],[363,143],[482,143]]){
    const cx=u*width/540,cy=v*h/180,r=width*.026;
    c.save();c.translate(cx,cy);c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.clip();
    c.rotate((x*mirror)/(width*.034));c.drawImage(im,-cx,-cy,width,h);c.restore();
   }
  }else{
   if(kind==='rail'){
    c.save();c.beginPath();c.rect(0,0,width*.375,h);c.rect(width*.525,0,width*.475,h);c.rect(width*.375,h*.69,width*.15,h*.31);c.clip();c.drawImage(im,0,0,width,h);c.restore();
   }else c.drawImage(im,0,0,width,h);
   if(kind==='ship'&&withBox)box(width*.57,h*.39,width*.108,h*.122,mirror);
   if(kind==='rail'&&withBox)box(width*.449,h*.688,width*.149,h*.537,mirror);
   if(kind==='air'&&hatch<.999){
    const bx=width*.72,by=h*.403,bw=width*.052,bh=h*.178;
    c.fillStyle='#1c2f43';c.fillRect(bx,by,bw,bh);
    c.fillStyle='#acbac4';c.fillRect(bx,by,bw,Math.max(1,bh*hatch));
    c.strokeStyle='#d1dbe1';c.lineWidth=1;c.strokeRect(bx,by,bw,bh);
   }
  }
  c.restore();
 }
 function box(x,y,w,h,mirror=1){
  c.save();c.translate(x,y);c.fillStyle='#3d536a';c.fillRect(-w*.5,-h,w,h);
  if(images.box.width){c.drawImage(images.box,-w*.5,-h,w,h)}
  if(images.logo.width&&w>34){
   c.save();c.scale(mirror<0?-1:1,1);if(!images.logo.naturalWidth)c.globalCompositeOperation='screen';
   const s=w*.37,sh=s*108/388;c.drawImage(images.logo,-s*.5,-h*.52-sh*.5,s,sh);c.restore();
  }
  c.restore();
 }
 function line(x,y,X,Y,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 function shadow(x,y,w){
  c.save();c.translate(x,y+2);c.scale(w*.46,Math.max(2,w*.009));const d=c.createRadialGradient(0,0,0,0,0,1);d.addColorStop(0,'#091c3270');d.addColorStop(1,'#091c3200');c.fillStyle=d;c.fillRect(-1,-1,2,2);c.restore();
 }
 function backplate(w,h,y,p){
  const sky=c.createLinearGradient(0,0,0,y);
  sky.addColorStop(0,'#fafcfd');sky.addColorStop(1,'#d6e5f0');c.fillStyle=sky;c.fillRect(0,0,w,h);
  const floor=c.createLinearGradient(0,y,w,h);
  floor.addColorStop(0,'#060f1b');floor.addColorStop(1,'#0b1a30');c.fillStyle=floor;c.fillRect(0,y,w,h-y);
  c.save();c.beginPath();c.rect(0,0,w,y);c.clip();
  const stride=Math.min(h*.30,w*.29);c.translate(w*(.5+.025*Math.sin(p*Math.PI)),y*.59);
  for(const s of [-1,1]){
   c.save();c.scale(s,s);c.strokeStyle=s>0?'#3e95c21c':'#0f355918';c.lineWidth=stride*.24;
   c.beginPath();c.moveTo(-stride*.02,stride*.5);c.lineTo(stride*1.06,-stride*.58);
   c.moveTo(.27*stride,-.58*stride);c.lineTo(1.06*stride,-.58*stride);c.lineTo(1.06*stride,.21*stride);c.stroke();c.restore();
  }c.restore();
 }
 function rear(x,y,w,h,closed,turn){
  const rw=w*turn;if(rw<.2)return;
  c.save();c.translate(x-rw/2,y-h);c.scale(rw,h);
  const im=images.rear;
  c.save();c.beginPath();
  const hull=[[.012,0],[.986,0],[1,.78],[.974,.86],[.945,.86],[.945,1],[.704,1],[.704,.932],[.56,.932],[.56,.985],[.44,.985],[.44,.932],[.296,.932],[.296,1],[.052,1],[.052,.86],[.026,.86],[0,.78]];
  hull.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.clip();
  c.drawImage(im,im.width*.306,im.height*.141,im.width*.388,im.height*.726,0,0,1,1);c.restore();
  for(const side of [-1,1]){
   const f=range(0,.92,closed-(side>0?.08:0)),span=.47*Math.sin(Math.PI*(f-.5));
   c.save();c.translate(.5+side*.47,.021);c.scale(-side,1);
   const edge=Math.max(.008,Math.abs(span)),inside=span<0;
   c.scale(inside?-edge:edge,1);
   const metal=c.createLinearGradient(0,0,1,0);
   [0,.05,.4,.86,1].forEach((z,i)=>metal.addColorStop(z,(inside?['#6e7b85','#c2c9cc','#e4e8e9','#aab4bd','#718190']:['#172938','#455967','#304553','#263b48','#0b202c'])[i]));
   c.fillStyle=metal;c.fillRect(0,0,1,.731);
   for(let i=1;i<9;i++){
    line(i/9,.04,i/9,.695,'#031d3055',.029);line(i/9+.022,.04,i/9+.022,.695,'#ffffff39',.015);
   }
   for(const j of [.19,.76]){
    line(j,.003,j,.724,'#182833',.047);line(j-.01,.003,j-.01,.724,'#b4bec4',.024);
    for(const v of [.06,.31,.56,.68]){c.fillStyle='#8999a2';c.fillRect(j-.05,v,.1,.015)}
    c.fillStyle='#dbe2e5';c.fillRect(j-.07,.56,.24,.009);
   }
   for(const v of [.06,.26,.46,.66]){c.fillStyle='#647684';c.fillRect(-.033,v,.19,.026);c.fillStyle='#cad2d5';c.fillRect(-.033,v,.19,.008)}
   c.restore();
  }
  c.restore();
 }
 function turningModel(index,x,y,width,opacity,loaded){
  const bin=Math.round(18*facing),n=index*19+bin;
  const scale=Math.min(width/230,(y||host.clientHeight*.46)*.31/110);
  c.save();c.translate(x,y-scale*111);c.scale(scale,scale);c.globalAlpha=opacity;
  function tile(i){c.drawImage(images.turn,i%10*300,Math.floor(i/10)*222,300,222,-150,-111,300,222)}
  tile(n);
  if(loaded&&index<3){
   const [u,v]=reg.anchor.down[n],[a,b]=reg.anchor.down[76+bin],z=reg.scale[index]/reg.scale[4];
   c.translate(u-a*z,v-b*z);c.scale(z,z);tile(76+bin);
  }
  c.restore();
 }
 function crane(x,beam,boxY,bw,bh,lineW){
  line(x-bw*.67,beam,x+bw*.67,beam,'#6f8598',lineW);
  for(const k of [-.36,.36])line(x+k*bw*.55,beam,x+k*bw,boxY-bh,'#4e6577',Math.max(.8,lineW*.32));
  line(x-bw*.48,boxY-bh,x+bw*.48,boxY-bh,'#978569',lineW*.84);
 }
 function seaSurface(w,y,p,alpha){
  if(!alpha)return;
  c.save();c.globalAlpha=alpha;
  for(let j=0;j<3;j++){
   c.beginPath();for(let i=0;i<=64;i++){const x=i*w/64,yy=y+2+j*5+Math.sin(i*.38+p*25+j)*1.7;i?c.lineTo(x,yy):c.moveTo(x,yy)}
   c.strokeStyle=['#8cb7d3a5','#72a8c58a','#487a9e68'][j];c.stroke();
  }c.restore();
 }
 function rails(w,y,p,alpha){
  if(!alpha)return;
  c.save();c.globalAlpha=alpha;
  line(0,y+2,w,y+2,'#90aab6a8');line(0,y+7,w,y+7,'#6b849799');
  for(let x=-24+(p*90)%24;x<w;x+=24)line(x,y,x+5,y+9,'#62798a7f');
  c.restore();
 }
 function caption(w,h,y,p,s,portrait){
  const txt=labels[s]||'',words=txt.split(' '),first=words.shift()||'',rest=words.join(' ');
  const lines=[first,rest].map(v=>document.documentElement.lang==='ka'?v:v.toUpperCase());
  const margin=w*.075,room=portrait?w*.85:w*.51,top=y+h*(portrait?.057:.060);
  c.font='600 100px GGFira,sans-serif';
  const f=Math.min(100*room/Math.max(1,...lines.map(v=>c.measureText(v).width)),h*(portrait?.072:.082),portrait?Math.max(22,(h-top-109)/2.96):100);
  c.textAlign='left';c.textBaseline='top';c.font='600 '+f+'px GGFira,sans-serif';
  for(let j=0;j<2;j++){c.fillStyle=j?'#8ac7f2':'#f7fbff';c.fillText(lines[j],margin,top+j*f*1.11)}
  const group=[1,1,2,2,3,3,4][s],right=w-margin,left=portrait?margin:w*.697;
  const foot=portrait?top+f*2.96+12:top+f*1.82;
  c.textAlign='right';c.textBaseline='bottom';c.font='300 '+Math.min(w*.078,h*.057)+'px GGFira,sans-serif';
  c.fillStyle='#eef7fd';c.fillText(String(group).padStart(2,'0'),right,foot-11);
  line(left,foot,right,foot,'#577993');
  line(left,foot,left+(right-left)*p,foot,'#96d5fa',2);
  for(let i=0;i<=32;i++)line(left+i*(right-left)/32,foot+4,left+i*(right-left)/32,foot+(i%8?8:14),i/32<=p?'#96d5fa':'#577993',1);
 }
 function draw(stamp){
  frame=0;if(failed||!visible||document.hidden||!section.isConnected)return;
  if(!Object.values(images).every(im=>im.width))return;
  const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;
  if(!layer.isConnected){
   host.insertBefore(layer,base.nextSibling);host.setAttribute('data-gg-studio','');section.dataset.ggUnified='';
   document.body.dataset.routeReady='';
   document.fonts?.ready.then(()=>{rev++;queue()});
  }
  const from=section.getBoundingClientRect().top+scrollY, span=Math.max(1,section.clientHeight-h);
  const current=clamp((scrollY-from)/span),p=reduce.matches?0:track(current,stamp,span,queue,scrollY>from+span+16);
  if(Math.abs(p*span-lastY)>.27){direction=p*span<lastY;lastY=p*span}
  facing=reduce.matches?0:advanceFacing(facing,direction,lastAt?Math.min(65,Math.max(8,stamp-lastAt)):16);lastAt=stamp;
  if(Math.abs(facing-Number(direction))>.002&&!reduce.matches)queue();
  const mirror=facing<.5?1:-1;
  const q=studioPose(p),s=q.scene,t=q.t;
  const portrait=w<h*.9, y=h*(portrait?.495:.454);
  const ratio=Math.min(devicePixelRatio||1,1.7,Math.sqrt(1750000/(w*h)));
  const cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio));
  const key=[cw,ch,Math.round(p*12000),Math.round(facing*1000),rev].join('/');
  if(key===lastKey)return;lastKey=key;
  if(layer.width!==cw||layer.height!==ch){layer.width=cw;layer.height=ch}
  c.setTransform(cw/w,0,0,ch/h,0,0);c.imageSmoothingQuality='medium';
  backplate(w,h,y,p);
  const unit=Math.min(w,h*1.34),names=['road','ship','rail','air'];
  const widths=(portrait?[.72,.76,.82,.71]:[.47,.57,.69,.54]).map(z=>unit*z);
  const shift=widths.map(z=>Math.min(w*.142,(w-z)*.36));
  const turnMix=range(.005,.26,facing)*(1-range(.74,.995,facing))*(s===0?range(.47,.68,t):1);
  const land=(i,x,width,opacity=1,loaded=true,fy=y,angle=0,hatch=1)=>{
   if(i!==3||angle===0){c.save();c.globalAlpha=opacity;shadow(x,fy,width);c.restore()}
   paint(names[i],x,fy,width,mirror,opacity*(1-turnMix),angle,loaded,hatch);
   if(turnMix>.001)turningModel(i,x,fy,width,opacity*turnMix,loaded);
  };
  const deck=(i,x,z)=>({x:x+Math.cos(Math.PI*facing)*z*[-.09,.07,-.051,.245][i],y:y-z*[.068,.159,.0302,.109][i],w:z*[.786,.108,.149,.05][i],h:z*[.175,.0317,.052,.046][i]});
  const flow=v=>v*.5+.5*ease(v);
  const water=range(.19,.32,p)*(1-range(.46,.59,p)),rail=range(.46,.59,p)*(1-range(.72,.87,p));
  seaSurface(w,y,p,water);rails(w,y,p,rail*.68);
  if(p<.32){
   c.save();c.globalAlpha=.45*(1-water);c.setLineDash([unit*.052,unit*.033]);c.lineDashOffset=p*unit*1.6;
   line(0,y+5,w,y+5,'#92b2ca',1.15);c.restore();
  }
  if(s===0){
   const closed=range(.006,.30,t),orbit=range(.31,.68,t);
   const tw=widths[0],rh=mix(Math.min(y*.64,w*.44),tw*.251,orbit);
   // Keep the rear hinge and the cab on the same pivot during an interrupted orbit.
   const yaw=orbit*mix(Math.abs(Math.cos(Math.PI*facing)),1,range(.48,.67,t))*Math.PI/2;
   const rw=rh*.8*Math.cos(yaw),side=tw*Math.sin(yaw);
   const x=w*.5+shift[0]*flow(clamp((t-.30)/.70)),join=x+mirror*(rw-side)/2;
   if(side>.2){
    c.save();c.translate(join, y);c.scale(side/tw,rh/(tw*.251));
    shadow(mirror*tw*.5,0,tw);
    paint('road',mirror*tw*.5,0,tw,mirror,1-turnMix);
    c.restore();
    if(turnMix>.001)turningModel(0,x,y,tw,turnMix,true);
   }
   if(rw>.2){
    c.save();c.globalAlpha=1-turnMix;
    shadow(x-mirror*side*.5,y,rw*1.3);rear(x-mirror*side*.5,y,rw,rh,closed,1);c.restore();
   }
  }else if(s%2===1){
   const i=(s-1)/2,j=i+1;
   const enter=range(0,.27,t),leave=range(.73,1,t);
   const a=mix(widths[i],Math.min(.425*w,widths[i]*.83),enter);
   const b=mix(Math.min(.425*w,widths[j]*.83),widths[j],leave);
   const ax=mix(w/2+shift[i],.747*w,enter)+.036*w*t;
   const bx=mix(w*.219+w*.036*t,w/2-shift[j],leave);
   const src=deck(i,ax,a),dest=deck(j,bx,b);
   land(i,ax,a,1-range(.72,.94,t),false);
   land(j,bx,b,range(.09,.27,t),false,y,0,q.hatch);
   const u=q.travel,lift=q.lift;
   const bw=mix(src.w,dest.w,u),bh=mix(src.h,dest.h,u);
   const cx=mix(src.x,dest.x,u),cy=mix(src.y,dest.y,u)-Math.min(h*.1,w*.112)*lift;
   if(j!==3){
    if(lift>.001){
     c.save();c.globalAlpha=clamp(lift*4);
     crane(cx,Math.min(y-h*.25,cy-bh-12),cy,bw,bh,Math.max(1.4,unit*.003));c.restore();
    }
    box(cx,cy,bw,bh);
   }else{
    const load=range(.34,.71,t),unpack=range(.24,.4,t);
    c.save();c.globalAlpha=1-unpack;
    box(mix(src.x,w*.5,unpack),mix(src.y,y,unpack)-lift*.035*h,src.w,src.h);c.restore();
    const px=mix(w*.5,dest.x,load),py=mix(y,dest.y,range(.36,.54,t));
    const pallet=images.pallet,pw=mix(unit*.073,dest.w,load);
    c.save();c.globalAlpha=unpack*(1-range(.86,1,load));
    for(const z of [-1,1])line(px+pw*.33*z,y,px-pw*.31*z,py,'#536e87',1.4);
    line(px-pw*.63,py,px+pw*.63,py,'#7b8d9a',2);
    c.drawImage(pallet,px-pw/2,py-pw*pallet.height/pallet.width,pw,pw*pallet.height/pallet.width);c.restore();
   }
  }else{
   const i=s/2,x=w/2+shift[i]*(flow(t)*2-1),alt=i===3?range(.06,1,t):0;
   const z=widths[i]*(1-.27*alt),fy=y-alt*h*.155;
   if(alt>0){
    c.save();c.globalAlpha=alt*.52;
    for(const q of [0,5])line(x-mirror*z*.38,fy-z*.08+q,x-mirror*z*.75,fy+q,'#91bcd5',1.4);
    c.restore();
   }
   land(i,x,z,1,true,fy,-.14*mirror*range(0,.46,alt));
  }
  const title=s%2?s+(t<.5?-1:1):s;
  caption(w,h,y,p,title,portrait);
  if(label&&label.textContent!==labels[title])label.textContent=labels[title]||'';
  if(reset)reset.hidden=p<.11;
  section.dataset.stage=['road','quay','sea','port','rail','air-transfer','air'][s];
  section.dataset.direction=direction?'up':'down';
  section.dataset.rawProgress=current.toFixed(4);
  section.dataset.frame=String(Math.round(p*1000));
  section.dataset.trailerDoors=s===0?(1-range(.006,.30,t)).toFixed(3):'0';
  section.dataset.airHatch=q.hatch.toFixed(3);
  section.dataset.facing=facing.toFixed(2);
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 addEventListener('pageshow',queue);document.addEventListener('visibilitychange',queue);reduce.addEventListener?.('change',queue);
 if('ResizeObserver'in window)new ResizeObserver(queue).observe(host);
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)queue()}).observe(section);
 reset?.addEventListener('click',()=>{window.scrollTo({top:section.getBoundingClientRect().top+scrollY,behavior:'instant'});queue()});
 queue();return true;
}
