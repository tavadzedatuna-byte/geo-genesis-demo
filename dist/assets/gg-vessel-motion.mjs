// A single curved sea leg. Both coordinates share one playhead, so the
// vessel pulls away and approaches bow-first instead of sliding sideways.
const clamp=(x)=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const mix=(a,b,t)=>a+(b-a)*t;
export function makeSeaPass({start,end,fromX,toX,fromZ,toZ,clearance=16.7}){
 const dx=toX-fromX,dz=toZ-fromZ;
 function pose(p){
  const u=ease((p-start)/(end-start)),v=1-u;
  const sx=mix(fromX,toX,u),sz=fromZ+dz*ease(u)-64*clearance*u**3*v**3;
  const zSlope=30*dz*u*u*v*v-192*clearance*u*u*v*v*(1-2*u);
  return {sx,sz,shipYaw:Math.atan2(-zSlope,dx)};
 }
 function stern(p,back){
  const s=pose(p),yaw=s.shipYaw+(back?Math.PI:0);
  return [s.sx-20.4*Math.cos(yaw),s.sz+20.4*Math.sin(yaw)];
 }
 const count=360;
 const arcs=[false,true].map(back=>{
   let length=0;const points=[];
   for(let i=0;i<=count;i++){
    const [x,z]=stern(mix(start,end,i/count),back);
    if(i)length+=Math.hypot(x-points[i-1][0],z-points[i-1][1]);
    points.push([x,z,length]);
   }
   return points;
 });
 function wake(p,back){
  const arc=arcs[+back],i=clamp((p-start)/(end-start))*count,lo=Math.floor(i);
  const at=mix(arc[lo][2],arc[Math.min(count,lo+1)][2],i-lo);
  const tail=[[...stern(p,back),0]],total=arc[count][2];
  for(let j=1;j<=6;j++){
   const target=Math.max(0,Math.min(total,at+(back?18:-18)*j));
   let a=0,b=count;
   while(b-a>1){const m=(a+b)>>1;if(arc[m][2]<target)a=m;else b=m;}
   const x=arc[a],y=arc[b],t=clamp((target-x[2])/Math.max(.0001,y[2]-x[2]));
   tail.push([mix(x[0],y[0],t),mix(x[1],y[1],t),Math.abs(target-at)]);
  }
  return tail;
 }
 return {pose,wake,stern};
}
