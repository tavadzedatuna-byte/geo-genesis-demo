// Fit the rotated airframe against all four sides of the camera frustum.
// Coordinates are relative to the fuselage axis, in model metres.
const points=[];
for(const [x,y,z] of [[-22.2,4,1],[-19.43,11.5,0.3],[-21.09,5.3,7.4],[-7.33,5.4,20.2],[-8.88,3,2],[3.33,3,2],[7.33,1.2,7.3],[22.2,4,1],[15.54,0,1],[-4.44,0,2],[11.1,6,2]])
 for(const sign of [-1,1])points.push([x,y,z*sign]);
export function fitAir(lens,plane,p,aspect){
 // The apron is revealed only once the entire parked aircraft is in shot.
 plane.visible=p>=.772;
 if(p<=.745)return;
 const ramp=(a,b)=>{const t=Math.max(0,Math.min(1,(p-a)/(b-a)));return t*t*(3-2*t)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const {eyes,target}=lens,center=plane.position.toArray();center[1]+=4.5;
 const delta=eyes.map((x,i)=>x-target[i]),old=Math.hypot(...delta);
 const follow=ramp(.748,.811),rise=ramp(.943,.985);
 const aim=target.map((x,i)=>mix(x,center[i],follow));
 const unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)};
 const back=unit(delta.map((v,i)=>mix(v/old,[.68,-.87,.23][i],rise)));
 const right=unit([back[2],0,-back[0]]);
 const up=[back[1]*right[2],back[2]*right[0]-back[0]*right[2],-back[1]*right[0]];
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
 const tan=Math.tan(lens.fov*Math.PI/360);
 plane.updateMatrix();
 const m=plane.matrix.elements;
 let fit=0;
 for(const [x,y,z] of points){
  const d=aim.map((v,i)=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]-v);
  fit=Math.max(fit,dot(d,back)+Math.max(Math.abs(dot(d,right))/(aspect*.81*tan),Math.abs(dot(d,up))/(.64*tan)));
 }
 const distance=mix(old,Math.max(fit+2,Math.min(old,Math.max(43,fit*1.13))*(1+.34*rise)),ramp(.745,.772));
 lens.eyes=aim.map((v,i)=>v+distance*back[i]);lens.eyes[1]=Math.max(3.4,lens.eyes[1]);lens.target=aim;
 // Release the tracking camera before the pin ends. Keep the aircraft flying
 // in the projected direction of the nose until even its tail is off screen.
 if(p>.973){
  const t=Math.min(1,(p-.973)/.023);
  const fly=t*t*(2-t);
  const side=distance*tan*aspect*2.14*fly;
  const lift=distance*tan*.22*fly;
  plane.position.x+=right[0]*side+up[0]*lift;
  plane.position.y+=up[1]*lift;
  plane.position.z+=right[2]*side+up[2]*lift;
 }
}
export function exitSky(windowEl){
 const style=document.createElement('style');
 style.textContent=`
 #home.gg-terminal[data-rig] [data-reel-window]::after{opacity:var(--shade,1)!important}
 #home.gg-terminal[data-rig] [data-reel-window]::before{opacity:var(--shade,1)!important}
 /* Keep the full scroll track, but reclaim the sticky window's footprint. */
 .gg-home-page #home.gg-terminal[data-rig]{
   margin-bottom:calc(var(--bar) + env(safe-area-inset-top) - 100vh + 1px);margin-bottom:calc(var(--bar) + env(safe-area-inset-top) - 100lvh + 1px);
   z-index:2;
 }
 .gg-home-page[data-gg-reading] #home.gg-terminal[data-rig]{visibility:hidden;pointer-events:none}
 .gg-home-page[data-gg-reading] #home.gg-terminal [data-reel-window]>canvas{visibility:hidden}
 .gg-home-page:not([data-gg-reading]) > .gg-route-canvas{visibility:hidden}
 #home.gg-terminal .gg-distance{display:none!important}
 #home.gg-terminal [data-reel-window] .gg-world-controls{opacity:var(--shade,1)!important}
 `;
 document.head.append(style);
 return p=>{
  const u=Math.min(1,Math.max(0,(p-.953)/.033));
  windowEl.style.setProperty('--shade',1-u*u*(3-2*u));
 };
}
