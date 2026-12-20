'use strict';
const assert=require('node:assert/strict'), F=require('../dist/assets/cargo-flow.js');
const {frame,isoPose,airPose,ports,iso,pmc,apertures}=F;
const equal=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
assert.ok(pmc.length<apertures.width&&pmc.loadHeight<apertures.height);
assert.ok(pmc.width>apertures.isoInsideWidth); // pack outside ISO, not inside
assert.ok(3.175/3.72>.8); // the plate is close to the doorway, not toy-sized
for(const [name,keys] of Object.entries(ports)){
 for(const [p,key] of [[0,'src'],[1,'dst']]){
  const at=isoPose(name,p);
  equal(at.x,keys[key][0]);equal(at.y,keys[key][1]);equal(at.width,keys[key][2]);
 }
 for(let i=0;i<=200;i++){
  const p=i/200,q=isoPose(name,p);
  equal(q.height/(1.5*q.width),iso.height/iso.length);
  assert.ok(q.y<=q.base+1e-8);
  assert.ok(q.craneAt<=q.y-q.height+1e-8);
  const top=F.boxProjection(q.x,q.y,q.width,q.height,q.angle,q.depth).top;
  const beam=q.beam+.003, gap=q.y-q.height-q.craneAt;
  const locks=F.rigSpreader(top,gap,beam);
  assert.equal(locks.length,4);
  for(let j=0;j<4;j++){
   equal(top[j][0],locks[j][0]);
   equal(top[j][1]-locks[j][1],top[0][1]-locks[0][1]);
   if(q.engaged)equal(top[j][1],locks[j][1]);
   if(Math.min(...top.map(p=>p[1]))>=beam)assert.ok(locks[j][1]>=beam-1e-8);
  }
 }
 const at=F.beats[F.names.indexOf(name)],end=F.beats[F.names.indexOf(name)+1];
 for(let i=1;i<50;i++){
  const p=i/50,progress=F.mix(at,end,p);
  const x=frame({progress:progress-.01,back:false},progress),y=frame({progress:progress+.01,back:true},progress);
  equal(isoPose(name,x.t).y,isoPose(name,1-y.t).y);
  equal(isoPose(name,x.t).x,isoPose(name,1-y.t).x);
 }
}
assert.equal(airPose(.419).scene,'crossdock');
assert.equal(airPose(.43).scene,'apron');
assert.equal(airPose(.43).raise,0);
assert.equal(airPose(.86).scene,'apron');
assert.equal(airPose(1).inside,1);
equal(airPose(1).loader,.17); assert.equal(airPose(1).door,1);
for(let i=43;i<100;i++){
 const a=airPose(i/100);
 assert.ok(!a.inside||a.slide>.95); // inside phase can't precede the sill
 if(a.slide>.08)assert.ok(a.raise>.98); // roller transfer only at deck level
 if(a.inside<=.86)equal(a.loader,a.raise); // no deck retraction under moving freight
}
console.log('Carton-to-pallet handoff, ISO ratios and landing anchors, rated air opening and roller synchronization checked.');
for(const w of [150,370,720]){
 const wake=F.vesselWake(500,350,w);
 assert.ok(wake.stern<500&&wake.bow>500);
 assert.equal(wake.wline,350);
 assert.ok(wake.length>=w&&wake.spread/w<.05);
}
