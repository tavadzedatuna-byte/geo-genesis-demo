// The last part gets extra swipe distance without stretching road, sea, or rail.
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(lo,hi,p)=>{
  const t=clamp((p-lo)/(hi-lo));
  return t*t*t*(t*(t*6-15)+10);
};
const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));

export function extendAirScroll(raw,total,extra){
  if(total<=extra||raw<=0||raw>=1)return raw;
  const old=total-extra, pixels=raw*total, start=.916;
  if(pixels<=start*old)return pixels/old;
  let lo=start,hi=1;
  for(let i=0;i<20;i++){
    const p=(lo+hi)/2;
    if(p*old+extra*ease(start,1,p)<pixels)lo=p;
    else hi=p;
  }
  return (lo+hi)/2;
}

export function airFinale(pose,lens,interior,[endX,endZ]){
  const {p,ax,airLift,airZ,airBank,airYaw,airPitch}=pose;
  const base=[ax,airLift*12,airZ],rotation=[airBank,airYaw,airPitch];
  if(interior||p<=.949)return {position:base,rotation,lens};

  // After takeoff, keep climbing and follow the direction the nose turns toward.
  const depart=ease(.950,1,p);
  const distance=224*depart;
  const bank=ease(.952,.971,p)*(1-ease(.975,.994,p));
  const heading=1.03;
  const dx=Math.cos(heading),dz=-Math.sin(heading);
  const position=[base[0]+distance*dx,base[1]+17*depart,base[2]+distance*dz];

  // Release the chase into a stable runway-to-horizon shot. The plane gets
  // smaller in perspective and then blends into the existing scene fog.
  const release=ease(.949,.979,p);
  const eyes=[endX-47*dx,15.5,endZ-47*dz];
  const target=[endX+55*dx,17.5,endZ+55*dz];
  return {
    position,
    rotation:[mix(airBank,0,release)+.16*bank,mix(airYaw,heading,ease(.950,.982,p)),mix(airPitch,.035,release)],
    lens:{...lens,eyes:blend(lens.eyes,eyes,release),target:blend(lens.target,target,release)}
  };
}

// Move cargo inside first, swing the hatch shut next, then begin the ground roll.
// Position alone drives the hatch, so rewinding opens it at the same frames.
export const airDoorTiming=Object.freeze({openFrom:.813,openAt:.838,loaded:.891,closeAt:.912,roll:.915,lift:.930});
export function airDoorPose(p){
  const t=airDoorTiming;
  const open=ease(t.openFrom,t.openAt,p)*(1-ease(t.loaded,t.closeAt,p));
  return {open,angle:-2.12*open,closed:open<=0.0001};
}

// Direction stays latched across stops and handoffs. Do not reset orientation
// just because the derivative of position reaches zero.
export function facingTurn(p, backwards, strength=1){
  const yaw=backwards?Math.PI*clamp(strength):0;
  return {road:yaw,sea:yaw,rail:yaw,air:yaw,box:yaw*(1-ease(.729,.785,p))};
}
// Opposite loading bays face the same loader when the stopped jet is reversed.
// Offset is measured in the aircraft's local X/Z plane about its load point.
export function bayDock(side){
  // Forward main-deck door on the 747-8 body, clear of the wing root.
  return {x:8.5*side,z:1.976*side};
}
export function advanceFacing(current, backwards, milliseconds){
  const want=backwards?1:0,step=clamp(milliseconds/185);
  return current<want?Math.min(want,current+step):Math.max(want,current-step);
}

export function trailerReverseDoor(progress){
  // The trailer rolls to a stop at .071, then the rear doors swing out.
  return Math.PI*.56*(1-ease(.004,.071,progress));
}
export function reverseRearLens(lens,box,progress,yaw){
 const angle=yaw*(1-ease(.071,.145,progress)),c=Math.cos(angle),s=Math.sin(angle);
 const around=(point)=>{
   const x=point[0]-box[0],z=point[2]-box[2];
   return [box[0]+x*c+z*s,point[1],box[2]-x*s+z*c];
 };
 return {...lens,eyes:around(lens.eyes),target:around(lens.target)};
}
