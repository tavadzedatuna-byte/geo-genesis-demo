'use strict';
/* Scroll position selects the scene. Scroll direction selects the route;
 * each handoff has a source, a lifted phase, and a destination in either direction. */
((scope) => {
 const clamp=n=>Math.max(0,Math.min(1,n));
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 // Longer cargo handling beats give the crane and roller deck time to read.
 // Animation remains a pure function of scroll; it never coasts after the gesture.
 const beats=[0,.108,.269,.384,.557,.658,.891,1];
 const names=['road','truckload','sea','shipload','rail','airport','air'];
 function frame(previous,position){
  const progress=clamp(position);
  let step=names.findIndex((_,i)=>progress<beats[i+1]);
  if(step===-1)step=names.length-1;
  const local=clamp((progress-beats[step])/(beats[step+1]-beats[step]));
  const delta=previous?progress-previous.progress:0;
  const back=previous&&(Math.abs(delta)>.00035?(delta<0):Boolean(previous.back));
  return {step,progress,t:back?1-local:local,name:names[step],back:Boolean(back)};
 }
 // Keep short editorial joins reversible; the opening itself remains one camera move.
 function matchCut(state){
  if(state.step<1)return 0;
  const edge=beats[state.step];
  const width=Math.min(.022,(beats[state.step+1]-edge)*.19);
  return 1-ease(0,width,state.progress-edge);
 }
 function handoff(t,vertical){
  const grip=ease(.04,.14,t), release=ease(.86,.96,t);
  const lift=ease(.13,.34,t), settle=ease(.66,.87,t), horizontal=ease(.28,.72,t);
  const elevation=vertical?ease(.13,.87,t):lift*(1-settle);
  return {grip:grip*(1-release),capture:grip,lift:elevation,x:horizontal,secure:settle,release,
   swing:Math.sin(horizontal*Math.PI*1.25)*(vertical?0:Math.max(0,lift-settle))*.019};
 }
 // Projected plate-space geometry is shared by the renderer and tests.
 const iso={length:12.192,height:2.896,width:2.438};
 const pmc={length:3.175,width:2.438,loadHeight:1.62};
 const apertures={width:3.72,height:3.05,isoInsideWidth:2.35};
 const ports={
  truckload:{src:[.397,.629,.496,0],dst:[.182,.305,.086,.026],beam:.128,clearance:.104,depth:[.075,.177]},
  shipload:{src:[.741,.435,.244,-.154],dst:[.522,.692,.547,0],beam:.258,clearance:.086,depth:[.19,.072]}
 };
 function isoPose(name,p){
  const c=ports[name],s=c.src,d=c.dst;
  const travel=ease(.23,.77,p),up=ease(.085,.34,p),down=ease(.68,.93,p);
  const base=mix(s[1],d[1],travel);
  const width=mix(s[2],d[2],travel),height=width*iso.height/iso.length*1.5;
  const lifted=Math.max(c.beam+.023+height,base-c.clearance*up*(1-down));
  const x=mix(s[0],d[0],travel),angle=mix(s[3],d[3],travel);
  const engaged=p>=.085&&p<=.93;
  const craneAt=lifted-height-mix(.09,0,ease(0,.085,p))-mix(0,.095,ease(.93,1,p));
  return {x,y:lifted,base,width,height,angle,engaged,beam:c.beam,craneAt,depth:mix(c.depth[0],c.depth[1],travel),travel};
 }
 // Project a rigid box as a complete solid, rather than rotating a flat card.
 function boxProjection(cx,cy,w,h,tilt,depth){
  const co=Math.cos(tilt),si=Math.sin(tilt);
  const transform=(x,y)=>[cx+x*co-y*si,cy+x*si+y*co];
  const x=w*.5,dx=w*depth*.68,dy=-w*depth*.32;
  const front=[[ -x,-h],[x,-h],[x,0],[-x,0]].map(([u,v])=>transform(u,v));
  const far=[[-x+dx,-h+dy],[x+dx,-h+dy],[x+dx,dy],[-x+dx,dy]].map(([u,v])=>transform(u,v));
  return {front,roof:[far[0],far[1],front[1],front[0]],end:[front[1],far[1],far[2],front[2]],
   top:[front[0],front[1],far[1],far[0]],foot:[front[3],front[2],far[2],far[3]]};
 }
 // A rigid four-lock spreader rises as a unit. Its four contact points
 // follow the same projected roof corners as the box, with no stretching.
 function rigSpreader(top,gap,beam){
  const lift=Math.min(Math.max(0,gap),Math.max(0,Math.min(...top.map(v=>v[1]))-beam));
  return top.map(([x,y])=>[x,y-lift]);
 }
 // Absolute poses make camera direction changes continuous, with no reset or jump.
 // Below .43: land-side unload and pack. Above it: airside high-loader and door.
 function airPose(p){
  const cut=.43;
  if(p<cut){
   const t=p/cut, travel=ease(.09,.81,t);
   return {scene:'crossdock',t,travel,packed:ease(.75,.995,t)};
  }
  const t=(p-cut)/(1-cut);
  const raise=ease(.075,.57,t),slide=ease(.55,.81,t),inside=ease(.80,.885,t);
  const door=ease(.885,.988,t);
  // Keep the roller deck aligned until the pallet is clear of the sill.
  return {scene:'apron',t,raise,slide,inside,door,loader:raise*(1-ease(.86,1,inside)*.45-.38*door)};
 }
 function vesselWake(x,y,width){
  // The vessel faces right. Water disturbance starts at the stern,
  // then spreads behind it as the energy dissipates.
  return {stern:x-width*.47,bow:x+width*.462,wline:y,length:width*1.02,spread:width*.042};
 }
 const api={frame,matchCut,vesselWake,handoff,isoPose,airPose,boxProjection,rigSpreader,iso,pmc,apertures,ports,beats,names,clamp,ease,mix};
 if(typeof module!=='undefined')module.exports=api;else scope.GGCargo=api;
})(typeof window==='undefined'?{}:window);
