'use strict';
((scope)=>{
 const clamp=n=>Math.min(1,Math.max(0,n));
 const ease=(a,b,x)=>{const n=clamp((x-a)/(b-a));return n*n*(3-2*n);};
 const duration=4780;
 function arrivalPose(ms){
  const t=clamp(ms/duration);
  return {door:ease(.105,.57,t),camera:ease(.58,.96,t),copy:ease(.77,.99,t),done:t>=1};
 }
 // Four corners of each panel, projected around a vertical hinge. The
 // free edge gains depth as both heavy doors swing and meets at the seam.
 function doorPanel(bounds,side,shut){
  const [l,t,r,b]=bounds, middle=(l+r)*.5;
  const hinge=side<0?l:r, reach=Math.sin(shut*Math.PI*.5);
  const gain=Math.sin(shut*Math.PI)*.032*(b-t), half=(r-l)*.5;
  const free=hinge-side*half*reach;
  return [[hinge,t],[free,t-gain],[free,b+gain],[hinge,b]];
 }
 // Preserve room on both sides of the doors even on a tall phone.
 function arrivalFrame(w,h,iw,ih,side){
  const scale=Math.min(Math.max(w/iw,h/ih)*(1.015+side*.26),w/(iw*.366)*.78,h/ih*1.29);
  const ww=iw*scale,hh=ih*scale;
  return {ww,hh,x:(w-ww)*(.50+side*(w/h<.9?.054:.19)),y:(h-hh)*.50};
 }
 function orbitGeometry(w,b,amount){
  const theta=amount*(Math.PI*.5);
  const z=Math.cos(theta),x=Math.sin(theta);
  // The side uses the very same road sprite's visible aspect ratio.
  const rearFace=b.ww*.383,sideFace=b.hh*.726*(3*.968/.747)*(1+.10*x);
  const total=rearFace*z+sideFace*x;
  const compress=Math.min(1,w*(.89-.15*x)/Math.max(1,total));
  const rear=rearFace*compress*z,side=sideFace*compress*x;
  const scaleY=compress*(1+.10*x);
  const a=(w-rear-side)*.5+amount*w*.093;
  return {a,join:a+rear,far:a+rear+side,rear,side,scaleY,skew:x*z*.12,theta};
 }
 const departureCut=.26;
 function departureMix(progress){return ease(0,departureCut,progress);}
 const api={duration,arrivalPose,doorPanel,arrivalFrame,orbitGeometry,departureCut,departureMix};if(typeof module!=='undefined')module.exports=api;else scope.GGArrival=api;
})(typeof window==='undefined'?{}:window);
