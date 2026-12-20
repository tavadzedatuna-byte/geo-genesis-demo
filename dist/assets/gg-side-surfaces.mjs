import {routeAtDistance} from './gg-side-handoff.mjs?v=39';
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const u=limit(x,0,1);return u*u*(3-2*u);};
const ink=(a)=>'rgba(97,125,146,'+limit(a,0,1)+')';
function line(ctx,points,stroke,width,dash=[],offset=0){
 if(points.length<2)return;
 ctx.beginPath();
 points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
 ctx.setLineDash(dash);ctx.lineDashOffset=offset;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([]);
}
function track(route,d,sy,side=0){
 const o=routeAtDistance(route,d),a=routeAtDistance(route,d-3),b=routeAtDistance(route,d+3);
 const l=Math.hypot(a.x-b.x,a.y-b.y)||1;
 const nx=(a.y-b.y)/l,ny=(b.x-a.x)/l;
 return {x:o.x+nx*side,y:o.y+ny*side-sy,nx,ny};
}
function points(route,a,b,sy,step=9,side=0){
 const count=Math.max(1,Math.ceil((b-a)/step));
 return Array.from({length:count+1},(_,i)=>track(route,a+(b-a)*i/count,sy,side));
}
function clipAtY(route,y){
 const a=route.samples; if(y<=a[0].y)return 0;
 if(y>=a.at(-1).y)return a.at(-1).dist;
 let lo=0,hi=a.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(a[m].y<y)lo=m;else hi=m;}
 const x=a[lo],z=a[hi],t=limit((y-x.y)/Math.max(.001,z.y-x.y),0,1);
 return x.dist+(z.dist-x.dist)*t;
}
export function accentEnvelope(distance,center,radius,alpha=1){
 return alpha*(1-smooth(Math.abs(distance-center)/radius));
}
function wash(ctx,c,r,weight){
 if(weight<.01)return;
 const g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,r);
 g.addColorStop(0,ink(weight));g.addColorStop(.52,ink(weight*.47));g.addColorStop(1,ink(0));ctx.fillStyle=g;
 ctx.fillRect(c.x-r,c.y-r,r*2,r*2);
}
// The exact original aircraft trace, shared by all four silhouettes.
function aircraftTrail(ctx,route,sy,actor,mobile){
 const {pos,alpha}=actor;
 if(alpha<.006)return;
 const size=mobile?.78:1,radius=mobile?83:118,step=24;
 const lo=Math.max(0,pos-radius),hi=Math.min(route.end.dist,pos+radius);
 for(let d=Math.ceil(lo/step)*step;d<=hi;d+=step){
  const a=accentEnvelope(d,pos,radius,alpha);
  if(a<.015)continue;
  const s=Math.round(d/step)%2?1:-1,c=track(route,d,sy,8.1*s*size);
  wash(ctx,c,11*size,.11*a);
  wash(ctx,track(route,d+5,sy,9.5*s*size),7.2*size,.095*a);
 }
}
// Barely visible rails directly around the train; the shared trail stays intact.
function faintRails(ctx,route,sy,{pos,alpha},mobile){
 const size=mobile?.78:1,radius=mobile?115:165,step=10;
 const lo=Math.max(0,pos-radius),hi=Math.min(route.end.dist,pos+radius);
 for(let d=lo;d<hi;d+=step){
  const next=Math.min(d+step,hi);
  const a=accentEnvelope((d+next)/2,pos,radius,alpha);
  if(a<.035)continue;
  const p=track(route,(d+next)/2,sy),tick=5.7*size;
  line(ctx,[{x:p.x-p.nx*tick,y:p.y-p.ny*tick},{x:p.x+p.nx*tick,y:p.y+p.ny*tick}],ink(.13*a),.82*size);
  for(const side of [-1,1])
   line(ctx,points(route,d,next,sy,5,side*4.1*size),ink(.21*a),.9*size);
 }
}
function ground(ctx,route,sy,{kind,pos,alpha},mobile){
 const r=mobile?111:166,scale=mobile?.78:1;
 const lo=Math.max(0,pos-r),hi=Math.min(route.end.dist,pos+r);
 for(let d=lo;d<hi;d+=12){
  const end=Math.min(d+12,hi),a=accentEnvelope((d+end)/2,pos,r,alpha);
  if(a<.015)continue;
  for(const side of [-1,1]){
   const edge=points(route,d,end,sy,3,side*scale*8);
   if(kind===1){
    for(const [i,p] of edge.entries()){
     const t=(d+(end-d)*i/(edge.length-1)),offset=side*(Math.sin(t*.18)*1.7+Math.abs(t-pos)*.052);
     p.x+=p.nx*offset;p.y+=p.ny*offset;
    }
   }
   line(ctx,edge,kind===0?ink(.33*a):'rgba(54,145,193,'+.49*a+')',1);
  }
  if(!kind)line(ctx,points(route,d,end,sy),ink(.5*a),1.2,[6,6],d);
 }
}
export function paintSideSurfaces(ctx,route,sy,height,mobile,state){
 const top=clipAtY(route,sy-28),bottom=clipAtY(route,sy+height+28);
 const base=points(route,top,bottom,sy,10);
 ctx.save();
 line(ctx,base,ink(.072),mobile?3.4:4.4);
 line(ctx,base,ink(.34),mobile?.96:1.14);
 const actors=state.handoff?.t===null?[{kind:state.handoff.kind,pos:state.n.dist,alpha:1}]:
   [state.handoff.one,state.handoff.two];
 for(const actor of actors){
  aircraftTrail(ctx,route,sy,actor,mobile);
  if(actor.kind<2)ground(ctx,route,sy,actor,mobile);
  if(actor.kind===2)faintRails(ctx,route,sy,actor,mobile);
 }
 ctx.restore();
}
