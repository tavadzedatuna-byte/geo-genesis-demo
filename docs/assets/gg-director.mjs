const sat=x=>Math.max(0,Math.min(1,x));
const ease=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;

// Elevate the tracking camera along the ship's longitudinal axis. The small
// horizontal separation keeps lookAt well defined throughout the arc.
export function overhead(lens,pose){
 const p=pose.p, blend=ease(.358,.398,p)*(1-ease(.416,.455,p));
 if(!blend)return;
 const x=pose.sx,z=pose.sz;
 const distance=46/Math.tan(lens.fov*Math.PI/360)/1.38;
 const focus=[x,1.5,z];
 const eye=[x-2.5*Math.cos(pose.shipYaw),distance,z+2.5*Math.sin(pose.shipYaw)];
 lens.eyes=lens.eyes.map((a,j)=>mix(a,eye[j],blend));
 lens.target=lens.target.map((a,j)=>mix(a,focus[j],blend));
}
export function roadShot(host,label){
 const truck=new Image(),box=new Image();
 truck.src='/geo-genesis-demo/assets/truck-profile.webp';box.src='/geo-genesis-demo/assets/journey-container.webp';
 const sheet=document.createElement('canvas');
 sheet.className='gg-profile-shot';sheet.setAttribute('aria-hidden','true');
 host.append(sheet);
 const c=sheet.getContext('2d');
 const words=label.split(' '),line1=words.shift(),line2=words.join(' ');
 const ka=document.documentElement.lang==='ka';
 const logo=new Image();logo.src='/geo-genesis-demo/assets/logo.webp';
 const sheetKey='gg-studio';

 let last=null;
 return (p,back)=>{
  const t=sat((p-.153)/.091);
  if(!c||!truck.naturalWidth||t===0||t===1){
   if(last!==null){sheet.hidden=true;last=null;host.style.removeProperty('--gg-shot-label');host.removeAttribute('data-'+sheetKey)}
   return;
  }
  const w=host.clientWidth,h=host.clientHeight,portrait=w<h*.9;
  const pixel=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h)));
  const cw=Math.round(w*pixel),ch=Math.round(h*pixel);
  if(sheet.width!==cw||sheet.height!==ch){sheet.width=cw;sheet.height=ch}
  const key=[cw,ch,t,back,box.naturalWidth,logo.naturalWidth].join('/');
  if(key===last)return;
  sheet.hidden=false;last=key;
  c.setTransform(cw/w,0,0,ch/h,0,0);c.textAlign='left';
  const alpha=ease(0,.095,t)*(1-ease(.905,1,t));
  // Reveal the ground first, then the vehicle, so the two cameras
  // never show overlapping silhouettes.
  sheet.style.opacity='1';
  sheet.style.clipPath='inset('+((1-alpha)*100)+'% 0 0 0)';
  host.style.setProperty('--gg-shot-label',String(1-alpha));
  host.toggleAttribute('data-'+sheetKey,alpha>.62);
  const y=h*mix(.645,portrait?.49:.454,ease(.01,.34,t));
  const sky=c.createLinearGradient(0,0,0,y);
  sky.addColorStop(0,'#fafcfd');sky.addColorStop(1,'#d6e5f0');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const floor=c.createLinearGradient(0,y,w,h);
  floor.addColorStop(0,'#060f1b');floor.addColorStop(1,'#0b1a30');
  c.fillStyle=floor;c.fillRect(0,y,w,h-y);
  c.save();c.beginPath();c.rect(0,0,w,y);c.clip();
  // The two angled strokes follow the company monogram.
  const stride=Math.min(h*.33,w*.30),ax=mix(w*.38,w*.66,t);
  c.translate(ax,y*.56);c.lineWidth=stride*.24;
  for(const side of [-1,1]){
   c.save();c.scale(side,side);c.strokeStyle=side>0?'#3e95c21c':'#0f355918';
   c.beginPath();c.moveTo(-stride*.02,stride*.5);c.lineTo(stride*1.06,-stride*.58);
   c.moveTo(.27*stride,-.58*stride);c.lineTo(1.06*stride,-.58*stride);c.lineTo(1.06*stride,.21*stride);
   c.stroke();c.restore();
  }
  c.restore();
  const size=Math.min(w*(portrait?.72:.43),h*1.05);
  const x=mix(w*.045+size*.5,w*.955-size*.5,.68*t+.32*ease(0,1,t));
  c.save();c.globalAlpha=ease(.58,.83,alpha);c.translate(x,y);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#021325a6');shade.addColorStop(1,'#02132500');
  c.save();c.scale(size*.55,size*.016);c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
  if(back)c.scale(-1,1);
  c.scale(size/540,size/540);c.translate(-270,-162);
  c.drawImage(truck,0,0,540,180);
  if(box.naturalWidth){c.save();c.filter='grayscale(1) sepia(.4) hue-rotate(164deg) saturate(1.55) brightness(1.12)';c.drawImage(box,11,30,424,94);c.restore()}
  if(logo.naturalWidth){
   c.save();c.translate(219,76);if(back)c.scale(-1,1);c.globalCompositeOperation='screen';
   c.filter='grayscale(1) invert(1) contrast(1.5) brightness(2)';c.globalAlpha*=.92;
   c.drawImage(logo,-72,-20,144,40);c.restore();
  }
  const angle=(back?-1:1)*(x-w*.5)/(size*18/540);
  for(const [u,v] of [[100,143],[143,143],[185,143],[363,143],[482,143]]){
   c.save();c.translate(u,v);c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.clip();c.rotate(angle);c.drawImage(truck,-u,-v,540,180);c.restore();
  }
  c.restore();
  const margin=w*.075,inner=w-2*margin;
  const room=portrait?inner:w*.54;
  const top=y+h*.055;
  c.textBaseline='top';
  const lines=[line1,line2].map(v=>ka?v:v.toUpperCase());
  c.font='600 100px GGFira,sans-serif';
  const font=Math.min(100*room/Math.max(...lines.map(v=>c.measureText(v).width)),h*.085);
  lines.forEach((v,j)=>{
   const reach=ease(.03+j*.055,.245+j*.055,t);
   c.save();c.globalAlpha=reach;
   c.fillStyle=j?'#8ac7f2':'#f7fbff';c.font='600 '+font+'px GGFira,sans-serif';
   c.fillText(v,margin+(1-reach)*font*.42,top+font*(1.12*j+.42*(1-reach)));
   c.restore();
  });
  const right=w-margin,foot=portrait?top+font*2.45+Math.min(w*.10,h*.09):top+font*1.85;
  const base=portrait?margin:w*.696;
  const dist=right-base;
  c.fillStyle='#577993';c.fillRect(base,foot,dist,1);
  c.fillStyle='#96d5fa';c.fillRect(base,foot-1,dist*t,2);
  for(let i=0;i<=32;i++){
   c.fillStyle=i/32<=t?'#95d5ff':'#577993';c.fillRect(base+i*dist/32,foot+4,1,i%8?4:10);
  }
  c.textBaseline='bottom';c.textAlign='right';
  c.font='300 '+Math.min(w*.092,h*.083)+'px GGFira,sans-serif';c.fillStyle='#f5f9ff';
  c.fillText('01',right,foot-12);
 };
}
