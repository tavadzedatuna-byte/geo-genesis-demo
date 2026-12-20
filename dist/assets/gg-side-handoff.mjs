import {smooth} from './gg-scroll-geometry.mjs?v=38';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x)=>Math.min(1,Math.max(0,x));
const sequence=[0,0,1,2,3,3,3];
const se=(a,b,x)=>smooth((x-a)/(b-a));
export function routeAtDistance(route,d){
 const a=route.samples;let lo=0,hi=a.length-1;
 d=Math.max(a[0].dist,Math.min(a.at(-1).dist,d));
 while(hi-lo>1){const m=(lo+hi)>>1;if(a[m].dist<d)lo=m;else hi=m;}
 const u=a[lo],v=a[hi],t=clamp((d-u.dist)/Math.max(.001,v.dist-u.dist));
 return {x:mix(u.x,v.x,t),y:mix(u.y,v.y,t)};
}
export function handoffPlan(rows,route,screenWidth){
 const a=route.samples,left=Math.min(...a.map(p=>p.x)),right=Math.max(...a.map(p=>p.x)),mid=(left+right)/2;
 const n=rows.length,out=[];
 for(let i=1;i<n;i++){
  if(sequence[i-1]===sequence[i])continue;
  const target=(rows[i-1].bottom+rows[i].top)/2;
  let nearest=null;
  for(let j=1;j<a.length;j++){
   const u=a[j-1],v=a[j],dx=v.x-u.x;
   if(Math.abs(dx)<.02||!((u.x<=mid&&v.x>=mid)||(v.x<=mid&&u.x>=mid)))continue;
   const t=clamp((mid-u.x)/dx),y=mix(u.y,v.y,t),score=Math.abs(y-target);
   if(!nearest||score<nearest.score)nearest={score,d:mix(u.dist,v.dist,t),y};
  }
  if(!nearest||nearest.score>85)continue;
  const radius=Math.min(219,(right-left)*.455), gap=Math.min(69,radius*.44);
  out.push({...nearest,from:sequence[i-1],to:sequence[i],radius,gap,cap:screenWidth<560?.355:Math.min(.51,screenWidth*.00063)});
 }
 return out;
}
export function handoffAt(plan,dist){
 let kind=sequence[0];
 for(const slot of plan){
  const start=slot.d-slot.radius,end=slot.d+slot.radius;
  if(dist<=start)break;
  if(dist>=end){kind=slot.to;continue;}
  const t=clamp((dist-start)/(end-start));
  // Both vehicles remain on the same path but occupy different distances.
  // At either endpoint the active vehicle is exactly back at the normal playhead.
  const leftIn=se(0,.34,t),rightOut=se(.66,1,t);
  const leave=1-se(.60,.88,t),enter=se(.14,.41,t);
  const carry=se(.28,.72,t),lift=se(.15,.38,t)*(1-se(.62,.89,t));
  const focus=se(0,.21,t)*(1-se(.80,1,t));
  return {kind:t<.5?slot.from:slot.to,t,focus,lift,carry,cap:slot.cap,
    one:{kind:slot.from,pos:dist-slot.gap*leftIn,alpha:leave},
    two:{kind:slot.to,pos:dist+slot.gap*(1-rightOut),alpha:enter}};
 }
 return {kind,t:null};
}
