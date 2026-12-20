// Track native scrolling without taking over touch, wheel or keyboard events.
// Bound latency for fast flicks. A direct section jump seeks immediately.
export function follower(){
 let value,stamp=0;
 return (target,at,span,queue,instant=false)=>{
  const dt=Math.min(36,Math.max(4,at-stamp));
  const delta=target-value;
  if(value==null||instant||Math.abs(delta)*span<.18||Math.abs(delta)*span>Math.max(1200,span*.55)){
   value=target;
  }else{
   const gap=target-value;
   const tau=Math.max(38,76-Math.abs(gap)*span*.08);
   value+=gap*(1-Math.exp(-dt/tau));
   queue();
  }
   stamp=at;
  return value;
 };
}
// Monotone cubic interpolation keeps camera velocity continuous at each cut.
export function timeline(x,keys){
 const last=keys.length-1;
 if(x<=0)return 0;if(x>=1)return 1;
 let i=0;while(i<last-1&&keys[i+1][0]<x)i++;
 const slope=k=>(keys[k+1][1]-keys[k][1])/(keys[k+1][0]-keys[k][0]);
 const tangent=k=>k===0?slope(0):k===last?slope(last-1):2/(1/slope(k-1)+1/slope(k));
 const [a,b]=keys[i],[c,d]=keys[i+1],t=(x-a)/(c-a);
 return b+(d-b)*t*t*(3-2*t)+(c-a)*t*(1-t)*((1-t)*tangent(i)-t*tangent(i+1));
}
const stages=[[0,0],[.088,.046],[.128,.094],[.157,.114],[.337,.19],[.45,.32],[.564,.48],[.668,.59],[.76,.72],[.823,.79],[.902,.915],[.929,.95],[.975,.97],[1,1]];
const fallback=[[0,0],[.105,.108*.42],[.139,.066],[.325,.107],[.45,.269],[.57,.384],[.68,.557],[.774,.658],[.904,.891],[1,1]];
export const reelTime=p=>timeline(p,stages);
export const canvasTime=p=>timeline(p,fallback);
