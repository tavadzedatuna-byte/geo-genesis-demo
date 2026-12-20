'use strict';
(() => {
 const reel=document.querySelector('.sim-hero'), coverTitle=reel?null:document.querySelector('.resource-wrap>h1[data-motion-cover]');
 const F=window.GGCargo, A=window.GGArrival, reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const resource=Boolean(coverTitle);
 const rig=reel?.querySelector('.sim-rig')||coverTitle?.querySelector('.gg-resource-film');
 const output=rig?.querySelector('canvas');
 if(!rig||!output||!F)return;
 let ctx=null;
 try{ctx=output.getContext('2d',{alpha:false,desynchronized:true});}catch{}
 if(!ctx){try{ctx=output.getContext('2d');}catch{}}
 if(!ctx){reel?.classList.add('sim-static');return;}
 const labels=[...rig.querySelectorAll('[data-sim-label]')], marks=[...rig.querySelectorAll('.film-meter i')], restart=rig.querySelector('.sim-restart'), play=rig.querySelector('.sim-play-opening');
 const urls={
  arrival:'journey-arrival.webp',yard:'journey-arrival-yard.webp',air:'reel-air-plate.webp',water:'reel-sea-plate.webp',rail:'reel-rail-plate.webp',mountain:'valley-viaduct.webp',
  plane:'reel-plane.webp',ship:'reel-ship.webp',train:'reel-train.webp',truck:'truck-profile.webp',
  airport:'journey-apron.webp',dock:'journey-terminal-dock.webp',loader:'journey-highloader.webp',pmc:'journey-pmc-pallet.webp',fork:'journey-forklift.webp',crate:'journey-crate.webp',loadship:'journey-ship.webp',loadtruck:'journey-truck.webp',cargo:'journey-container.webp'
 };
 const images={}, loaded=new Set(), failed=new Set();
 const openingKeys=['arrival','yard','truck','cargo'];
 let notifyFrame=queue;
 const descriptors=[['mountain','truck','cargo'],['loadtruck','cargo'],['water','ship','cargo'],['loadship','cargo'],['rail','train','cargo'],['airport','dock','loader','pmc','fork','crate'],['air','plane']];
 const fetch=(key)=>{
  if(images[key])return;
  const i=new Image();images[key]=i;i.decoding='async';i.fetchPriority=openingKeys.includes(key)?'high':key==='mountain'?'auto':'low';
  i.onload=()=>{loaded.add(key);revision++;notifyFrame();};i.onerror=()=>{failed.add(key);notifyFrame();};i.src='/geo-genesis-demo/assets/'+urls[key];
 };
 let ticket=0,previous=null,lastIndex=-1,showing=true,geo=null,revision=0,lastCanvas='',lastMeter=-1;
 const {clamp,ease,mix}=F;
 const scrollOnly=!resource&&!!A&&document.body?.classList.contains('gg-home-page');
 const motion=window.ggCanvasMotion,follow=motion?.follower();
 const studio=scrollOnly&&motion?.roadShot?.(rig,motion.label);
 const aerial=scrollOnly?new Image():null;
 if(aerial){aerial.onload=()=>{revision++;queue()};aerial.src='/geo-genesis-demo/assets/gg-nadir.webp'}
 if(scrollOnly)openingKeys.forEach(fetch);
 let entry=!scrollOnly&&!resource&&A&&!reduce.matches&&!location.hash&&scrollY<15?'pending':'done', entryStart=0,entryParked=false,entrySeen=false,manualEntry=false;
 if(entry==='pending'){rig.dataset.entry='waiting';openingKeys.forEach(fetch);}
 if(play)play.hidden=scrollOnly||!A;
 function endEntry(){
  if(entry==='done')return;
  entry='done';manualEntry=false;play?.removeAttribute('aria-busy');delete rig.dataset.entry;rig.style.removeProperty('--entry-copy');lastCanvas='';
 }
 function image(k){const a=images[k];return loaded.has(k)&&a?.naturalWidth?a:null;}
 const cargoFinish=new WeakMap();
 function brandCargo(src){
  if(!src)return null;
  if(cargoFinish.has(src))return cargoFinish.get(src);
  const b=document.createElement('canvas');b.width=src.naturalWidth;b.height=src.naturalHeight;
  // One livery for the tracked unit, independent of the mode or camera.
  // Preserve the photoreal corrugation, metal fitting and amber asset tag.
  try{
   const p=b.getContext('2d',{willReadFrequently:true});p.drawImage(src,0,0);
   const frame=p.getImageData(0,0,b.width,b.height),a=frame.data;
   for(let i=0;i<a.length;i+=4){
    const r=a[i],g=a[i+1],bl=a[i+2];
    if(r>g+8&&r>bl+17)continue;
    const lum=.2126*r+.7152*g+.0722*bl;
    a[i]=lum*.79+4;a[i+1]=lum*.92+9;a[i+2]=Math.min(255,lum*1.08+19);
   }
   p.putImageData(frame,0,0);cargoFinish.set(src,b);return b;
  }catch{cargoFinish.set(src,src);return src;}
 }
 const roadFinish=new WeakMap();
 function finishedRoad(img,cargo){
  if(!cargo)return img;
  if(roadFinish.has(img))return roadFinish.get(img);
  const layer=document.createElement('canvas'),w=img.naturalWidth,h=img.naturalHeight;
  layer.width=w;layer.height=h;const p=layer.getContext('2d');
  p.save();p.beginPath();p.rect(0,h*.69,w*.804,h*.31);p.rect(w*.804,0,w*.196,h);p.clip();
  p.drawImage(img,0,0,w,h);p.restore();
  p.drawImage(cargo,w*.023,h*.166,w*.779,h*.520);
  roadFinish.set(img,layer);return layer;
 }
 function cover(i,w,h,scale=1,focus=.50,top=.50){
  const zoom=Math.max(w/i.naturalWidth,h/i.naturalHeight)*scale, ww=i.naturalWidth*zoom, hh=i.naturalHeight*zoom;
  return {x:-(ww-w)*focus,y:-(hh-h)*top,ww,hh};
 }
 function stamp(img,b){ctx.drawImage(img,b.x,b.y,b.ww,b.hh);}
 const pt=(b,x,y)=>[b.x+b.ww*x,b.y+b.hh*y];
 function shade(x,y,rx,ry,alpha){
  ctx.save();ctx.translate(x,y);ctx.scale(Math.max(1,rx),Math.max(1,ry));
  const l=ctx.createRadialGradient(0,0,0,0,0,1);
  l.addColorStop(0,'rgba(7,19,25,'+alpha+')');l.addColorStop(1,'rgba(7,19,25,0)');
  ctx.fillStyle=l;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 function sprite(img,x,y,w,angle=0,mirror=false){
  if(!img)return;
  const h=w/img.naturalWidth*img.naturalHeight;
  ctx.save();ctx.translate(x,y);if(angle)ctx.rotate(angle);if(mirror)ctx.scale(-1,1);
  ctx.drawImage(img,-w*.5,-h,w,h);ctx.restore();
 }
 // Follow the same tagged 40-foot box onto the three ground/sea vehicles.
 function loadedSprite(kind,img,x,y,w,angle=0,mirror=false,phase=0){
  if(!img)return;
  const h=w*img.naturalHeight/img.naturalWidth,cargo=brandCargo(image('cargo'));
  ctx.save();ctx.translate(x,y);if(angle)ctx.rotate(angle);if(mirror)ctx.scale(-1,1);
  if(kind==='road'&&cargo){ // Keep original tyres and chassis, not the curtain body.
   ctx.drawImage(finishedRoad(img,cargo),-w*.5,-h,w,h);
   // As the tractor moves, the individual hub and tyre surfaces rotate
   // in phase with the road, rather than sliding a parked vehicle cutout.
   const radius=w*.0245;
   for(const wheel of [[.189,.790],[.267,.790],[.355,.790],[.669,.783],[.890,.784]]){
    const cx=(wheel[0]-.5)*w,cy=(wheel[1]-1)*h;
    ctx.save();ctx.translate(cx,cy);ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.clip();
    ctx.rotate(phase);
    const sr=radius/w*img.naturalWidth;
    ctx.drawImage(img,wheel[0]*img.naturalWidth-sr,wheel[1]*img.naturalHeight-sr,sr*2,sr*2,-radius,-radius,radius*2,radius*2);ctx.restore();
   }
  }else{
   ctx.drawImage(img,-w*.5,-h,w,h);
   if(cargo&&kind==='rail')ctx.drawImage(cargo,-w*.128,-h*.834,w*.148,h*.521);
   if(cargo&&kind==='sea')ctx.drawImage(cargo,-w*.079,-h*.491,w*.053,h*.177);
  }
  ctx.restore();
 }
 function atmosphere(w,h,t,color,upper){
  const cy=h*(upper?.35:.63);
  const g=ctx.createRadialGradient(w*(.43+t*.15),cy,0,w*(.43+t*.15),cy,Math.max(w,h)*.43);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(152,198,213,0)');
  ctx.save();ctx.translate(0,cy*.70);ctx.scale(1,.31);ctx.fillStyle=g;ctx.fillRect(0,0,w,h*2);ctx.restore();
 }
 function plane(w,h,p,back=false){
  const bg=image('air'), jet=image('plane');if(!bg)return false;
  const b=cover(bg,w,h,1.038+p*.023,.43+p*.13,.48);
  stamp(bg,b);
  const mobile=w<h*.9, ww=Math.min(w*(mobile?.77:.55),h*.96)*(1-.32*ease(.45,1,p));
  const x=mix(ww*.54+w*.03,w-ww*.54-w*.03,p),y=h*mix(.71,.405,ease(.025,1,p));
  sprite(jet,x,y,ww,(back?1:-1)*(.025+.16*ease(.015,.42,p)*(1-ease(.52,1,p))),back);
  if(!resource)rig.dataset.vehicleNose=back?"left":"right";
  if(!reduce.matches)atmosphere(w,h,p,'rgba(164,196,220,.13)',false);
  return true;
 }
 function trailingWake(x,y,width,p,foreground,back=false){
  const f=F.vesselWake(x,y,width);
  const line=Math.max(.45,width*.002);
  ctx.save();
  if(back){ctx.translate(2*x,0);ctx.scale(-1,1);}
  if(!foreground){
   // Foam advects away from the stern in either direction. A fixed seed
   // keeps the wave pattern stable when the same frame is revisited.
   const phase=back?1-p:p;
   const random=n=>{const a=Math.sin(n*12.9898+78.233)*43758.5453;return a-Math.floor(a)};
   const origin=f.stern+width*.022;
   const wash=ctx.createLinearGradient(origin-f.length,y,origin,y);
   wash.addColorStop(0,'#afdce000');wash.addColorStop(.75,'#b9dfe52c');wash.addColorStop(1,'#dceef453');
   ctx.fillStyle=wash;ctx.beginPath();ctx.moveTo(origin,y-line*1.6);
   ctx.lineTo(origin-f.length,y-f.spread);ctx.lineTo(origin-f.length,y+f.spread);
   ctx.lineTo(origin,y+line*1.6);ctx.closePath();ctx.fill();
   ctx.lineCap='round';
   for(let j=1;j<=460;j++){
    const u=(random(j)+phase*.65)%1,side=j%2?1:-1;
    const xx=origin-f.length*u,swirl=Math.sin(42*u+j)*.12;
    const yy=y+side*(line*1.4+u*f.spread)*(.1+.95*random(j+761)+swirl);
    ctx.globalAlpha=(1-u)**1.5*(.13+.55*random(j+574))*Math.min(1,u*50);
    stroke(xx,yy,xx+line*(1+9*random(j+405)),yy+line*swirl*4,line*(.5+random(j+87)),'#e0f2f7');
   }
  }else{
   const nose=f.bow;
   const bow=ctx.createLinearGradient(nose-width*.31,y,nose+width*.10,y);
   bow.addColorStop(0,'#daf1f500');bow.addColorStop(.7,'#d8eff482');bow.addColorStop(1,'#d7ecf200');
   ctx.beginPath();ctx.moveTo(nose+width*.068,y-1);
   ctx.quadraticCurveTo(nose-width*.034,y+width*.02,nose-width*.305,y+width*.014);
   ctx.strokeStyle=bow;ctx.lineWidth=line*1.75;ctx.stroke();
  }
  ctx.restore();
 }
 function water(w,h,p,back=false){
  const bg=image('water'), boat=image('ship');if(!bg)return false;
  const b=cover(bg,w,h,1.046+p*.019,.45+p*.10,.49);stamp(bg,b);
  if(!reduce.matches){
   const bands=w<680?11:18, floor=h*.291, section=(h-floor)/bands;
   const sx=-b.x*bg.naturalWidth/b.ww,sw=w*bg.naturalWidth/b.ww;
   const sy=-b.y*bg.naturalHeight/b.hh,sh=h*bg.naturalHeight/b.hh;
   for(let i=0;i<bands;i++){
    const y0=floor+i*section,u=i/bands;
    const wig=(Math.sin(u*19-p*11)*.64+Math.sin(u*45-p*17)*.36)*u*u;
    ctx.drawImage(bg,Math.max(0,Math.min(bg.naturalWidth-sw,sx+sw*.018*wig)),Math.max(0,Math.min(bg.naturalHeight-section/b.hh*bg.naturalHeight-2,sy+y0/h*sh+wig*sh*.007)),sw,(section+1.25)/b.hh*bg.naturalHeight,0,y0,w,section+1.25);
   }
  }
  if(boat){
   const mobile=w<h*.9, width=Math.min(w*(mobile?.77:.60),h*1.12), span=w-width-w*.08, x=width*.50+w*.04+span*p,y=h*.624+Math.sin(p*9)*h*.0014;
   const pitch=Math.cos(p*9)*.007;
   trailingWake(x,y,width,p,false,back);
   ctx.save();ctx.beginPath();ctx.rect(0,0,w,y-1);ctx.clip();
   loadedSprite('sea',boat,x,y+width*.017,width,pitch,back);ctx.restore();
   if(!resource)rig.dataset.vehicleNose=back?"left":"right";
   trailingWake(x,y,width,p,true,back);
   if(aerial?.naturalWidth){
    // Static overhead insert, framed with the full vessel visible.
    const weight=ease(.27,.46,p)*(1-ease(.62,.83,p));
    if(weight>0){
     ctx.save();ctx.globalAlpha=weight;ctx.translate(w/2,h/2);
     if(back)ctx.rotate(Math.PI);
     const ratio=aerial.naturalWidth/aerial.naturalHeight;
     const height=Math.max(h,w/ratio);
     ctx.drawImage(aerial,-height*ratio/2,-height/2,height*ratio,height);
     ctx.restore();
    }
   }
  }
  return true;
 }
 function ground(name,w,h,p,back=false){
  const isRoad=name==='road',bg=image(isRoad?'mountain':'rail'),actor=image(isRoad?'truck':'train');
  if(!bg)return false;
  const b=cover(bg,w,h,1.018+p*(isRoad?.097:.065),.43+p*.12,resource?.69:.53);
  stamp(bg,b);
  const y=b.y+b.hh*(isRoad?.774:.793);
  const mobile=w<h*.9,ww=Math.min(w*(mobile?(isRoad?.68:.77):(isRoad?.45:.64)),h*(isRoad?.76:1.34));
  const travel=ww*.5+w*.04;
  const x=isRoad?mix(w*.568,w-travel,p):mix(travel,w-travel,p);
  // The truck sprite includes 10.8% transparent padding below its tyres.
  // Register tread/steel contact against the actual deck or rail, not transparent padding.
  const spriteBase=actor?y+ww*(actor.naturalHeight/actor.naturalWidth)*(isRoad?.108:2/150):y;
  shade(x,y-1,ww*.47,Math.max(4,h*.006),.68);
  loadedSprite(name,actor,x,spriteBase,ww,0,back,p*16);
  if(!resource)rig.dataset.vehicleNose=back?"left":"right";
  const foreground=y+Math.max(2,ww*(isRoad?.004:.007));
  ctx.save();ctx.beginPath();ctx.rect(0,foreground,w,Math.max(0,h-foreground));ctx.clip();stamp(bg,b);ctx.restore();
  if(!reduce.matches)atmosphere(w,h,p,'rgba(153,189,204,.12)',true);
  return true;
 }
 const matteCache=new WeakMap();
 function plateMatte(plate){
  if(matteCache.has(plate))return matteCache.get(plate);
  const temp=document.createElement('canvas');
  temp.width=21;temp.height=22;
  const c=temp.getContext('2d',{alpha:false});
  c.drawImage(plate,0,0,21,22);
  matteCache.set(plate,temp);return temp;
 }
 function wideShot(plate,w,h){
  // Inside-page headings are panoramic, unlike the full-height main film.
  // Crop around the actual cargo path there instead of showing hard side mattes.
  if(resource&&w/h>1.62){const b=cover(plate,w,h,1,.50,.455);stamp(plate,b);return b;}
  const scale=Math.min(w/plate.naturalWidth,h/plate.naturalHeight),ww=plate.naturalWidth*scale,hh=plate.naturalHeight*scale;
  const b={x:(w-ww)/2,y:(h-hh)*(w/h<1.1?.455:.5),ww,hh};
  ctx.fillStyle='#112a3c';ctx.fillRect(0,0,w,h);
  // Single optical vignette. The matte inherits sky and ground tones but
  // contains no recognizable duplicate machinery or apparent second horizon.
  if(b.y>2||b.x>2){
   ctx.save();ctx.globalAlpha=.23;ctx.imageSmoothingQuality='high';ctx.drawImage(plateMatte(plate),-w*.10,-h*.10,w*1.20,h*1.20);ctx.restore();
  }
  stamp(plate,b);
  if(b.y>2){
   const g=ctx.createLinearGradient(0,0,0,h);
   const a=b.y/h,d=(b.y+b.hh)/h,band=Math.min(.086,b.hh*.16/h);
   g.addColorStop(0,'#112b3fea');g.addColorStop(a,'#142c3c47');g.addColorStop(a+band,'#112c3d00');
   g.addColorStop(d-band,'#0b1e3000');g.addColorStop(d,'#0b1e3060');g.addColorStop(1,'#0b2035dc');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  return b;
 }
 function stroke(x0,y0,x1,y1,line,color){
  ctx.lineWidth=line;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
 }
 function surface(points,fill){
  ctx.beginPath();
  for(let i=0;i<points.length;i++)i===0?ctx.moveTo(...points[i]):ctx.lineTo(...points[i]);
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
 }
 const pair=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 function texturedPlane(img,coords,color){
  const [a,b,c,d]=coords;
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  ctx.save();surface(coords);ctx.clip();
  ctx.transform((b[0]-a[0])/iw,(b[1]-a[1])/iw,(d[0]-a[0])/ih,(d[1]-a[1])/ih,a[0],a[1]);
  ctx.drawImage(img,0,0);
  if(color){ctx.fillStyle=color;ctx.fillRect(0,0,iw,ih);}
  ctx.restore();
 }
 function physicalContainer(box,sheet,w){
  if(!sheet)return;
  const {front,roof,end}=box;
  const rim=Math.max(.6,w*.006);
  // The roof and door planes are optically foreshortened but share the same eight corners.
  surface(roof,'#3c5570');
  for(let i=0;i<=30;i++){
   const t=i/30, a=pair(roof[0],roof[1],t), b=pair(roof[3],roof[2],t);
   stroke(...a,...b,Math.max(.55,w*.004),i%3===0?'#96a2a3a0':'#263e598a');
  }
  surface(end,'#1e3851');
  const [nt,ft,fb,nb]=end;
  stroke(...pair(nt,ft,.5),...pair(nb,fb,.5),rim,'#172931');
  for(const t of [.19,.40,.60,.81]){
   const a=pair(nt,ft,t),b=pair(nb,fb,t);
   stroke(...a,...b,Math.max(.65,w*.005),'#95a6aaaf');
   const a1=pair(a,b,.61),b1=pair(a,b,.67);
   stroke(...a1,...b1,Math.max(1,w*.007),'#c4b791');
  }
  texturedPlane(sheet,front,'#11293b0b');
  stroke(...front[0],...front[1],rim,'#a5a78d');
  stroke(...front[1],...front[2],rim,'#576d84');
  stroke(...roof[0],...roof[1],rim*.6,'#9aa39e');
 }
 function quay(name,w,h,p){
  const plate=image(name==='shipload'?'loadship':'loadtruck'),cargo=brandCargo(image('cargo'));if(!plate)return false;
  const b=wideShot(plate,w,h), pose=F.isoPose(name,p);
  const [x,y]=pt(b,pose.x,pose.y), wide=b.ww*pose.width, tall=b.hh*pose.height;
  const [,by]=pt(b,0,pose.base),[,beamY]=pt(b,0,pose.beam),[,hookY]=pt(b,0,Math.max(pose.beam+.006,pose.craneAt));
  const slat=Math.max(.8,b.ww*.0011);
  shade(x,by+1,wide*.48,b.ww*.009,.53*(1-clamp((by-y)/(.15*b.hh))));
  // The hoist supports a rigid lifting frame with four twist locks.
  const solid=F.boxProjection(x,y,wide,tall,pose.angle,pose.depth);
  const gap=Math.max(0,y-tall-hookY);
  const lock=F.rigSpreader(solid.top,gap,beamY+3);
  const [nearLeft,nearRight,farRight,farLeft]=lock;
  const mid=pair(pair(nearLeft,nearRight,.5),pair(farLeft,farRight,.5),.5);
  const railGap=Math.max(3,wide*.065),trolleyX=mid[0];
  ctx.fillStyle='#233847';ctx.fillRect(trolleyX-railGap*1.38,beamY- Math.max(2,b.ww*.003),railGap*2.76,Math.max(3,b.ww*.006));
  for(const [upperLower,axis] of [[[farLeft,nearLeft],-1],[[farRight,nearRight],1]]){
   for(const [i,[cx,cy]] of upperLower.entries()){
    const ox=trolleyX+axis*railGap+(i?slat:-slat);
    stroke(ox,beamY,cx,cy-1,slat*(i?1:.74),i?'#233442':'#263745bb');
    if(i)stroke(ox+.5,beamY,cx+.5,cy-1,slat*.36,'#bfccd5bc');
   }
  }
  physicalContainer(solid,cargo,wide);
  const steel=Math.max(1.5,b.ww*.004);
  for(const [a,b] of [[farLeft,farRight],[farLeft,nearLeft],[farRight,nearRight],[nearLeft,nearRight]]){
   stroke(a[0],a[1]-steel*.6,b[0],b[1]-steel*.6,steel,'#63543e');
   stroke(a[0],a[1]-steel,b[0],b[1]-steel,Math.max(.72,steel*.38),'#d0b674');
  }
  for(const [cx,cy] of lock){
   ctx.fillStyle=pose.engaged?'#b09a69':'#c3a472';
   ctx.fillRect(cx-steel*.56,cy-steel*1.1,steel*1.12,steel*1.2);
  }
  return true;
 }
 function scissor(img,b,raise){
  const [baseX,ground]=pt(b,.527,.798),[,deckY]=pt(b,0,mix(.715,.527,raise));
  const w=b.ww*.362,h0=w*img.naturalHeight/img.naturalWidth,sx=baseX-w*.51;
  const baseH=h0*.303, deckH=h0*.375, midY=ground-baseH*.67;
  // Texture-mapped chassis and roller-deck move independently; steel arms pivot between them.
  shade(baseX,ground+1,w*.49,b.hh*.016,.75);
  const a=sx+w*.19,z=sx+w*.645,upper=deckY+h0*.055;
  for(const [from,to] of [[a,z],[z,a]]){
   stroke(from,midY,to,upper,Math.max(3,w*.056),'#28323a');
   stroke(from,midY-1,to,upper-1,Math.max(2,w*.035),'#8b8b85');
   stroke(from,midY-2,to,upper-2,Math.max(.5,w*.009),'#c2bdaf');
  }
  ctx.fillStyle='#5e6566';ctx.beginPath();ctx.arc((a+z)/2,(midY+upper)/2,w*.012,0,Math.PI*2);ctx.fill();
  const ih=img.naturalHeight, iw=img.naturalWidth;
  ctx.drawImage(img,0,ih*.674,iw,ih*.326,sx,ground-baseH,w,baseH);
  ctx.drawImage(img,0,0,iw,ih*.375,sx,deckY-h0*.304,w,deckH);
 }
 function crossdock(w,h,q){
  const plate=image('dock'),crate=image('crate'),pallet=image('pmc'),fork=image('fork');if(!plate)return false;
  const b=wideShot(plate,w,h),t=q.t;
  const pull=ease(.04,.37,t),cart=ease(.31,.75,t),park=ease(.74,.96,t);
  // First lift the skid out of the ISO box; the forklift backs across the apron and sets it down.
  const carry=mix(.247,.771,.24*pull+.76*cart);
  const bottom=.619-.014*ease(.07,.22,t)+.089*ease(.28,.56,t)-.047*ease(.60,.78,t);
  const [x,y]=pt(b,carry,bottom),[,ground]=pt(b,0,mix(.735,.734,cart));
  const crateW=b.ww*mix(.142,.172,cart);
  const workerX=x+b.ww*(.068+.152*park),workerW=b.ww*.204;
  if(fork){
   shade(workerX,ground+1,workerW*.41,b.hh*.012,.56);
   const fw=fork.naturalWidth,fh=fork.naturalHeight,fh0=workerW*fh/fw,fx=workerX-workerW*.5;
   const split=.341;
   const bladeY=mix(y,ground-fh0*.071,park);
   ctx.drawImage(fork,fw*split,0,fw*(1-split),fh,fx+workerW*split,ground-fh0,workerW*(1-split),fh0);
   ctx.drawImage(fork,0,fh*.852,fw*split,fh*.105,fx,bladeY-fh0*.018,workerW*split,fh0*.105);
  }
  shade(x,y+2,crateW*.47,b.hh*.012,.47);
  if(crate&&q.packed<1){
   ctx.save();if(b.ww>690)ctx.filter='brightness(.82) saturate(.81)';
   sprite(crate,x,y,crateW);ctx.restore();
  }
  if(pallet&&q.packed>0){
   const pw=crateW*1.021,ph=pw*pallet.naturalHeight/pallet.naturalWidth;
   ctx.save();ctx.beginPath();ctx.rect(x-pw*.54,y-ph,pw*1.08,ph*q.packed+1);ctx.clip();
   if(b.ww>690)ctx.filter='brightness(.84) saturate(.82)';sprite(pallet,x,y,pw);ctx.restore();
  }
  if(pull<.45){ // Door frame in front until the skid clears the raised threshold.
   ctx.save();ctx.beginPath();const [l,u]=pt(b,.335,.256),[r,d]=pt(b,.385,.625);
   ctx.rect(l,u,r-l,d-u);ctx.clip();stamp(plate,b);ctx.restore();
  }
  return true;
 }
 // Hinge the panel from the original apron plate. The neighboring optical
 // skin fills the vacated silhouette as the raised panel swings down.
 function aircraftHatch(plate,b,close){
  if(close<.001)return;
  const hingeL=[.557,.330],hingeR=[.788,.299];
  const raisedL=[.499,.204],raisedR=[.759,.161];
  const shutL=[.553,.525],shutR=[.787,.528];
  const fold=(a,z)=>[mix(a[0],z[0],close),mix(a[1],z[1],close)];
  const clip=points=>{
   ctx.beginPath();points.forEach(([u,v],i)=>{const spot=pt(b,u,v);if(i)ctx.lineTo(...spot);else ctx.moveTo(...spot);});ctx.closePath();
  };
  function drawSkin(x,y,w,h){
   const iw=plate.naturalWidth,ih=plate.naturalHeight;
   ctx.drawImage(plate,iw*.796,ih*.177,iw*.197,ih*.372,b.x+b.ww*x,b.y+b.hh*y,b.ww*w,b.hh*h);
  }
  ctx.save();
  clip([raisedL,raisedR,[.778,.194],hingeR,hingeL,[.545,.245]]);
  ctx.clip();ctx.globalAlpha=ease(0,.21,close);
  drawSkin(.490,.151,.304,.195);ctx.restore();
  ctx.save();
  const panel=[hingeL,hingeR,fold(raisedR,shutR),fold(raisedL,shutL)];
  clip(panel);ctx.clip();
  const u=Math.min(...panel.map(q=>q[0])), v=Math.min(...panel.map(q=>q[1]));
  const dx=Math.max(...panel.map(q=>q[0]))-u, dy=Math.max(...panel.map(q=>q[1]))-v;
  if(dx>.004&&dy>.004)drawSkin(u,v,dx,dy);
  clip(panel);ctx.lineWidth=Math.max(1,b.ww*.003);ctx.strokeStyle='#596378';ctx.stroke();
  ctx.restore();
 }
 function aircraft(w,h,q,back=false){
  const plate=image('airport'),lift=image('loader'),pallet=image('pmc');if(!plate)return false;
  const b=wideShot(plate,w,h);
  if(lift)scissor(lift,b,q.loader);
  const stageX=mix(.465,.661,q.slide)+.028*q.inside;
  const stageY=mix(.715,.527,q.raise)-.006*q.slide-.035*q.inside;
  const palletW=b.ww*.181*(1-.33*q.inside);
  const [x,y]=pt(b,stageX,stageY);
  if(pallet){
   // The unit stays on the rollers, is below the cargo-door lintel, and is
   // occluded by the sill and fuselage after the full pallet clears the doorway.
   ctx.save();
   if(q.inside>0){
    const [dl,dt]=pt(b,.555,.320),[dr,db]=pt(b,.778,.525);
    ctx.beginPath();ctx.rect(dl,dt,dr-dl,db-dt);ctx.clip();
    ctx.globalAlpha=1-ease(.56,1,q.inside);
    if(b.ww>690)ctx.filter='brightness('+mix(.88,.63,q.inside)+')';
   }
   if(q.inside===0){
    shade(x,y+1,palletW*.46,b.hh*.007,.75);if(b.ww>690)ctx.filter='brightness(.86) saturate(.86)';
   }
   sprite(pallet,x,y,palletW);ctx.restore();
  }
  aircraftHatch(plate,b,q.door);
  rig.dataset.airHatch=q.door.toFixed(3);
  rig.dataset.handoffMode=back?'unload':'load';
  return true;
 }
 // Photo plate plus genuinely hinged panels, followed by a matched
 // lateral move into the established side-profile road scene.
 const arrivalDoor=[.317,.157,.683,.683];
 function drawDoors(bounds,b,pose){
   const railY=(a,c,t)=>mix(a,c,t);
   for(const sign of [-1,1]){
    const [top0,top1,bot1,bot0]=A.doorPanel(bounds,sign,pose.door);
    const from=(x,y)=>[mix(railY(top0[0],bot0[0],y),railY(top1[0],bot1[0],y),x),mix(railY(top0[1],bot0[1],y),railY(top1[1],bot1[1],y),x)];
    const edge=Math.max(.9,b.ww*.0017);
    const grad=ctx.createLinearGradient(top0[0],top0[1],top1[0]+sign*.001,bot1[1]);
    grad.addColorStop(0,sign<0?'#3a5370':'#2b425e');grad.addColorStop(.38,'#2a4260');grad.addColorStop(.90,'#1b3048');grad.addColorStop(1,'#243a53');
    ctx.beginPath();ctx.moveTo(...top0);ctx.lineTo(...top1);ctx.lineTo(...bot1);ctx.lineTo(...bot0);ctx.closePath();
    ctx.fillStyle=grad;ctx.fill();ctx.lineWidth=edge;ctx.strokeStyle='#6a7c83';ctx.stroke();
    if(pose.door>.14){
     for(const pos of [.41,.87]){
      const a=from(pos,.04),z=from(pos,.96);
      stroke(...a,...z,edge*2.3,'#14242f');stroke(a[0]-edge*.33,a[1],z[0]-edge*.33,z[1],edge*.67,'#89999c');
      for(const y of [.14,.46,.75,.9]){
       const c=from(pos-.036,y),d=from(pos+.036,y);
       stroke(...c,...d,edge*1.22,'#718087');
      }
     }
     const c=from(.40,.783),d=from(.61,.785);
     stroke(...c,...d,edge*1.5,'#aeafb0');
     const ta=from(.13,.957),tb=from(.88,.957);
     stroke(...ta,...tb,edge*.78,'#c54c3a');
    }
   }
 }
 // The two faces share a true seam as the camera moves around the same
 // vehicle. There is no dissolve to another plate or to the bridge.
 function arrival(w,h,pose,backdropOnly=false){
  const plate=image('arrival'),yard=image('yard'),truck=image('truck'),cargo=brandCargo(image('cargo'));
  if(!plate||!yard||!truck)return false;
  const side=pose.camera,b=A.arrivalFrame(w,h,plate.naturalWidth,plate.naturalHeight,0);
  const [l,t,r,bt]=arrivalDoor,bounds=[...pt(b,l,t),...pt(b,r,bt)];
  const matte=ctx.createLinearGradient(0,0,0,h);
  matte.addColorStop(0,'#607fa4');matte.addColorStop(.47,'#7089a0');matte.addColorStop(1,'#365269');
  ctx.fillStyle=matte;ctx.fillRect(0,0,w,h);
  if(b.y>0){
   const source=side<.00055?plate:yard;
   const iw=source.naturalWidth,ih=source.naturalHeight;
   ctx.drawImage(source,0,0,iw,3,b.x,0,b.ww,b.y+1);
   ctx.drawImage(source,0,ih-3,iw,3,b.x,b.y+b.hh-1,b.ww,h-b.y-b.hh+1);
  }
  if(side<.00055){
   stamp(plate,b);
   if(pose.door>.012)drawDoors(bounds,b,pose);
  }else{
   const pan=-b.ww*.047*side;
   const bg={...b,x:b.x+pan,ww:b.ww+b.ww*.047*side};
   stamp(yard,bg);
   if(!backdropOnly){
   const g=A.orbitGeometry(w,b,side);
   const [,floor]=pt(b,0,.866),[,roof]=pt(b,0,.140),rearH=(floor-roof)*g.scaleY;
   const [origL]=pt(b,.308,0), [origR]=pt(b,.691,0), rearScale=g.rear/(origR-origL);
   const floorY=floor-b.hh*.008*side;
   shade((g.a+g.far)*.5,floorY+2,(g.far-g.a)*.54,Math.max(4,rearH*.061),.79);
   if(g.side>8){
    for(const wheel of [[.20,.14],[.64,.08],[.88,.065]]){
     const off=g.side*wheel[0];shade(g.join+off,floorY-off*g.skew+1,g.side*wheel[1],Math.max(2,rearH*.022),.77);
    }
   }
   if(g.side>.6){
    const sw=truck.naturalWidth,sh=truck.naturalHeight;
    ctx.save();ctx.translate(g.join-1,floorY);ctx.transform(1,-g.skew,0,1,0,0);
    ctx.drawImage(finishedRoad(truck,cargo),sw*.012,sh*.147,sw*.968,sh*.747,0,-rearH,g.side+2,rearH);
    ctx.restore();
   }
   if(g.rear>.48){
    ctx.save();
    ctx.translate(g.join,floorY);
    ctx.transform(rearScale,g.skew*rearScale,0,g.scaleY,-origR*rearScale,-floor*g.scaleY-origR*g.skew*rearScale);
    const silhouette=[[.311,.141],[.690,.141],[.694,.694],[.685,.766],[.671,.865],[.326,.865],[.316,.766],[.306,.694]];
    ctx.beginPath();ctx.moveTo(...pt(b,...silhouette[0]));for(const p of silhouette.slice(1))ctx.lineTo(...pt(b,...p));ctx.closePath();ctx.clip();
    stamp(plate,b);drawDoors(bounds,b,pose);ctx.restore();
   }
   }
  }
  if(b.y>2){
   const fade=ctx.createLinearGradient(0,0,0,h);
   fade.addColorStop(0,'#142e45ba');fade.addColorStop(Math.max(.01,b.y/h),'#20395243');
   fade.addColorStop(Math.min(.43,(b.y+b.hh*.15)/h),'#20395200');
   fade.addColorStop(Math.max(.57,(b.y+b.hh*.85)/h),'#112c3d00');
   fade.addColorStop(Math.min(.99,(b.y+b.hh)/h),'#172d4466');fade.addColorStop(1,'#11293ec4');
   ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  }
  return true;
 }
 // A single truck moves from the final parked frame to the first road
 // composition. Only the scenery changes layers; the cab never doubles.
 function depart(w,h,p,back=false){
  const truck=image('truck'),plate=image('arrival'),road=image('mountain');
  if(!truck||!plate||!road)return ground('road',w,h,p,back);
  const k=A.departureMix(p);
  if(k===0)return arrival(w,h,A.arrivalPose(A.duration));
  const b=A.arrivalFrame(w,h,plate.naturalWidth,plate.naturalHeight,0),park=A.orbitGeometry(w,b,1);
  const ar=truck.naturalHeight/truck.naturalWidth, a=(park.side+2)/.968;
  const startX=park.join-1+a*(.5-.012),startY=b.y+b.hh*(.866-.008)+a*ar*(1-.894);
  const bg=cover(road,w,h,1.018+p*.097,.43+p*.12,.53),y=bg.y+bg.hh*.774;
  const mobile=w<h*.9,size=Math.min(w*(mobile?.68:.45),h*.76);
  const destX=mix(w*.568,w*.96-size*.5,p),destY=y+size*ar*.108;
  const x=mix(startX,destX,k),base=mix(startY,destY,k),width=mix(a,size,k);
  const contact=base-width*ar*.108, aligned={...bg,y:bg.y+contact-y};
  arrival(w,h,A.arrivalPose(A.duration),true);
  ctx.save();ctx.globalAlpha=k;stamp(road,aligned);ctx.restore();
  shade(x,contact,width*.49,Math.max(3,h*.006),mix(.71,.68,k));
  loadedSprite('road',truck,x,base,width,0,back,p*16);
  if(!resource)rig.dataset.vehicleNose=back?"left":"right";
  const foreground=contact+Math.max(2,width*.004);
  ctx.save();ctx.globalAlpha=k;ctx.beginPath();ctx.rect(0,foreground,w,Math.max(0,h-foreground));ctx.clip();stamp(road,aligned);ctx.restore();
  if(!reduce.matches){ctx.save();ctx.globalAlpha=k;atmosphere(w,h,p,'rgba(153,189,204,.12)',true);ctx.restore();}
  return true;
 }
 function transfer(name,w,h,p,back=false){
  if(name!=='airport')return quay(name,w,h,p);
  const q=F.airPose(p);
  if(q.scene==='crossdock'&&image('dock'))return crossdock(w,h,q);
  return aircraft(w,h,q.scene==='apron'?q:F.airPose(.43),back);
 }
 function display(w,h,state){
  // Reverse the vehicle, not the cargo handoff, plate, camera or foreground.
  // Scrubbing back retraces the very same world coordinate at this scroll point.
  const start=F.beats[state.step],end=F.beats[state.step+1];
  const p=clamp((state.progress-start)/(end-start));
  const back=!reduce.matches&&!!state.back;
  if(state.name==='air')return plane(w,h,p,back);
  if(state.name==='sea')return water(w,h,p,back);
  if(state.name==='rail'||state.name==='road')return ground(state.name,w,h,p,back);
  if(!resource)delete rig.dataset.vehicleNose;
  return transfer(state.name,w,h,p,back);
 }
 let bridgeFrame=null, bridgeKey='';
 function blendPrevious(w,h,cw,ch,state){
  if(reduce.matches||!document.createElement)return;
  const alpha=F.matchCut(state);
  if(alpha<.015||!descriptors[state.step-1]?.every(k=>image(k)))return;
  const edge=F.beats[state.step], prior=F.frame(state.back?{progress:edge+.01,back:true}:null,edge-.00001);
  const key=[state.step,state.back,revision,cw,ch].join(':');
  if(key!==bridgeKey){
   bridgeFrame||=document.createElement('canvas');
   bridgeFrame.width=cw;bridgeFrame.height=ch;
   const layer=bridgeFrame.getContext('2d');if(!layer)return;
   layer.setTransform(cw/w,0,0,ch/h,0,0);
   const active=ctx;let painted=false;
   try{
    ctx=layer;
    painted=prior.name==='road'&&A&&entrySeen?depart(w,h,1,state.back):display(w,h,prior);
   }finally{ctx=active;}
   if(!painted)return;
   bridgeKey=key;
  }
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(bridgeFrame,0,0,w,h);ctx.restore();
 }
 function resourceFilm(){
  // Carry the same composited vehicles, surfaces and container across the site,
  // without replaying the full opening or moving the page's copy.
  const chapters={
   about:{step:4,from:.20,to:.61},
   contact:{step:1,from:.11,to:.68},
   privacy:{step:2,from:.19,to:.62},
   terms:{step:3,from:.25,to:.73}
  };
  const ch=chapters[coverTitle.dataset.motionCover];if(!ch)return;
  let phase0=null, done=false, last='', watched=true;
  function paint(t){
   ticket=0;
   if(reduce.matches){rig.classList.remove('is-rendered');return;}
   if(!watched||document.hidden)return;
   const w=rig.clientWidth,h=rig.clientHeight;
   if(w<1||h<1||!descriptors[ch.step].every(key=>image(key)))return;
   const top=coverTitle.getBoundingClientRect().top;
   const scroll=clamp((Math.min(120,h*.40)-top)/Math.max(85,Math.min(220,h*.63)));
   if(phase0===null)phase0=t;
   const entry=ease(0,2400,t-phase0);
   if(entry<1&&!done)queueChapter();else done=true;
   const p=mix(ch.from,ch.to,clamp(entry*.21+scroll*.79));
   const fingerprint=[w,h,Math.round(p*230)].join(':');
   if(fingerprint===last)return;
   const d=Math.min(devicePixelRatio||1,1.25,Math.sqrt(530000/(w*h))),cw=Math.round(w*d),hh=Math.round(h*d);
   if(output.width!==cw||output.height!==hh){output.width=cw;output.height=hh;}
   ctx.setTransform(cw/w,0,0,hh/h,0,0);
   const g=F.beats[ch.step], b=F.beats[ch.step+1];
   if(display(w,h,{name:F.frame(undefined,(g+b)*.5).name,step:ch.step,progress:mix(g,b,p)})){
    last=fingerprint;rig.classList.add('is-rendered');
   }
  }
  function queueChapter(){if(!ticket)ticket=requestAnimationFrame(paint);}
  function boot(){if(reduce.matches){rig.classList.remove('is-rendered');return;}descriptors[ch.step].forEach(fetch);last='';queueChapter();}
  if('IntersectionObserver' in window)new IntersectionObserver(x=>{watched=x[0].isIntersecting;if(watched)queueChapter();}).observe(coverTitle);
  addEventListener('scroll',queueChapter,{passive:true});
  addEventListener('resize',queueChapter,{passive:true});
  addEventListener('pageshow',boot);
  if(reduce.addEventListener)reduce.addEventListener('change',boot);else reduce.addListener?.(boot);
  boot();
  return queueChapter;
 }
 if(resource){notifyFrame=resourceFilm()||(()=>{});return;}
 function measure(){
  const w=rig.clientWidth,h=rig.clientHeight;
  const r=reel.getBoundingClientRect(),top=parseFloat(getComputedStyle(rig).top)||0;
  const naturalStart=r.top+scrollY-top;
  // A sticky top inset can make the nominal start negative. Normalize to
  // the first reachable pixel, but keep the original end of the film.
  const start=Math.max(0,naturalStart);
  geo={w,h,start,span:Math.max(1,naturalStart+reel.clientHeight-h-start)};
 }
 function render(){
  ticket=0;
  if(!showing||document.hidden)return;
  if(!geo)measure();
  const {w,h,start,span}=geo;
  if(!w||!h)return;
  const target=clamp((scrollY-start)/span);
  const raw=scrollOnly&&follow&&!reduce.matches?motion.canvasTime(follow(target,performance.now(),span,queue,scrollY>start+span+16)):target;
  const openingEnd=F.beats[1]*.42;
  const openingPhase=scrollOnly&&!reduce.matches&&raw<=openingEnd;
  const road=scrollOnly&&!reduce.matches&&raw<F.beats[1];
  // Leave space on the same scroll timeline for the doors and camera orbit.
  // At the boundary the parked pose and first departure frame are identical.
  const seek=road?clamp((raw-openingEnd)/(F.beats[1]-openingEnd))*F.beats[1]:raw;
  const v=F.frame(previous,seek);
  if(scrollOnly&&previous&&raw!==previous.raw)rig.dataset.scrollDirection=raw<previous.raw?'up':'down';
  v.raw=raw;
  if(studio)studio(.153+.091*(raw-.066)/.041,!!v.back);
  previous=v;
  const now=performance.now();
  // Mobile WebKit may reflow the sticky header while it paints the address
  // bar and fonts. A brief layout offset is not an exit from the opening.
  if(scrollY>Math.max(21,start+15)){entryParked=false;if(entry!=='done')endEntry();}
  if(entry!=='done'&&!manualEntry&&(reduce.matches||location.hash))endEntry();
  if(play){play.hidden=scrollOnly||!A||v.progress>.10||entry==='playing';if(entry==='done')play.removeAttribute('aria-busy');}
  if(entry==='pending'){
   if(openingKeys.every(image)){
    entry='playing';entryStart=now;rig.dataset.entry='playing';rig.style.setProperty('--entry-copy','0');play?.removeAttribute('aria-busy');if(play)play.hidden=true;
   }else if(openingKeys.some(key=>failed.has(key)))endEntry();
  }
  const intro=openingPhase?A.arrivalPose(raw/openingEnd*A.duration):entry==='playing'?A.arrivalPose(now-entryStart):null;
  if(scrollOnly)rig.dataset.trailerDoors=(openingPhase?1-intro.door:0).toFixed(3);
  if(entry==='playing'&&intro?.done){entrySeen=true;entryParked=true;endEntry();}
  const leaving=(road&&!openingPhase||entrySeen&&!reduce.matches&&!location.hash&&v.name==='road')&&(v.back?1-v.t:v.t)<=A.departureCut;
  if(entry==='playing')queue();
  if(entry==='playing')rig.style.setProperty('--entry-copy',intro.copy);
  if(entryParked||leaving&&v.progress<.009)rig.dataset.entryParked='';else delete rig.dataset.entryParked;
  descriptors[v.step].forEach(fetch);
  if(descriptors[v.step+1])descriptors[v.step+1].forEach(fetch);
  if(descriptors[v.step-1])descriptors[v.step-1].forEach(fetch);
  // Preserve the last complete camera frame during a cold fast scroll.
  // Do not expose a plate then pop in the truck, ship, or handling gear.
  // Failed optional assets still use the existing renderer fallback.
  const necessary=openingPhase||entry==='playing'||entryParked?openingKeys:leaving&&scrollOnly?[...openingKeys,'mountain']:descriptors[v.step];
  if(!necessary.every(key=>image(key)||failed.has(key)))return;
  const amount=Math.round(raw*250)+(v.back?1000:0);
  if(lastMeter!==amount){
   lastMeter=amount;
   if(restart)restart.hidden=v.progress<.10;
   rig.dataset.direction=v.back?'back':'out';
   rig.dataset.intro=v.progress>.09?'off':'on';
   rig.style.setProperty('--film-intro',1-ease(.05,.145,raw));
   marks.forEach((m,i)=>m.style.setProperty('--mark',clamp((v.progress-F.beats[i])/(F.beats[i+1]-F.beats[i]))*100+'%'));
  }
  const maxPixels=w<680?755000:1650000;
  const d=Math.min(devicePixelRatio||1,w<680?1.55:1.52,Math.sqrt(maxPixels/(w*h)));
  const cw=Math.max(1,Math.round(w*d)),ch=Math.max(1,Math.round(h*d));
  const fingerprint=[cw,ch,revision,v.step,v.back,Math.round(v.t*240),openingPhase?Math.round(raw/openingEnd*440):entry==='playing'?Math.round((now-entryStart)/16):entryParked?'parked':leaving?'departure':'no-entry'].join(':');
  if(fingerprint===lastCanvas)return;
  if(!image(necessary[0]))return;
  if(output.width!==cw||output.height!==ch){output.width=cw;output.height=ch;}
  ctx.setTransform(cw/w,0,0,ch/h,0,0);ctx.imageSmoothingQuality='medium';
  if(!(openingPhase||entry==='playing'||entryParked?arrival(w,h,intro||A.arrivalPose(A.duration)):leaving?depart(w,h,v.back?1-v.t:v.t,v.back):display(w,h,v)))return;
  if(entry==='done'&&!openingPhase&&!entryParked&&!leaving)blendPrevious(w,h,cw,ch,v);
  lastCanvas=fingerprint;
  if(lastIndex!==v.step){
   lastIndex=v.step;rig.dataset.scene=v.name;
   labels.forEach((n,i)=>n.classList.toggle('is-current',i===v.step));
  }
  rig.classList.add('is-rendered');reel.classList.remove?.('sim-static');
 }
 function queue(){if(!ticket)ticket=requestAnimationFrame(render);}
 function invalid(){geo=null;lastCanvas='';queue();}
 addEventListener('scroll',queue,{passive:true});
 rig.addEventListener('focusin',e=>{if(e?.target===play||e?.target===restart)return;endEntry();queue();});
 addEventListener('resize',invalid,{passive:true});addEventListener('pageshow',invalid);
 window.visualViewport?.addEventListener('resize',invalid,{passive:true});
 document.addEventListener('visibilitychange',queue);
 if('ResizeObserver' in window)new ResizeObserver(invalid).observe(rig);
 if('IntersectionObserver' in window)new IntersectionObserver(e=>{showing=e[0].isIntersecting;queue();}).observe(reel);
 function resetStart(){
  entryParked=false;endEntry();previous=null;lastCanvas='';lastMeter=-1;
  if(!geo)measure();
  const root=document.documentElement,prior=root.style.scrollBehavior;
  root.style.scrollBehavior='auto';
  window.scrollTo(0,Math.max(0,Math.min(9,geo.start-2)));
  root.style.scrollBehavior=prior;
 }
 function playOpening(){
  if(!A)return;
  resetStart();
  manualEntry=true;entry='pending';rig.dataset.entry='waiting';play?.setAttribute('aria-busy','true');
  for(const key of openingKeys){if(failed.delete(key)){delete images[key];loaded.delete(key);}fetch(key);}
  queue();
 }
 play?.addEventListener('click',playOpening);
 restart?.addEventListener('click',()=>{if(A&&!reduce.matches&&!scrollOnly){playOpening();return;}resetStart();queue();});
 if(reduce.addEventListener)reduce.addEventListener('change',invalid);else reduce.addListener?.(invalid);
 // A failed opening must leave a short, usable page instead of a long static
 // scroller. Keep the last rendered frame when a later optional asset fails.
 if(typeof setTimeout==='function')setTimeout(()=>{
  if(!rig.classList.contains('is-rendered')){reel.classList.add('sim-static');lastCanvas='';geo=null;queue();}
 },6500);
 reel.classList.add('gg-ready');queue();
 if('requestIdleCallback' in window)window.requestIdleCallback(()=>descriptors.flat().forEach(fetch),{timeout:1100});
})();
