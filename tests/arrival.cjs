'use strict';
const assert=require('node:assert/strict'),A=require('../dist/assets/arrival-flow.js'),fs=require('node:fs');
const rect=[340,188,660,710];
assert.deepEqual(A.arrivalPose(0),{door:0,camera:0,copy:0,done:false});
assert.equal(A.departureMix(0),0);assert.equal(A.departureMix(A.departureCut),1);assert.ok(A.departureMix(.13)>.4&&A.departureMix(.13)<.6);
const stop=A.arrivalPose(A.duration);assert.deepEqual(stop,{door:1,camera:1,copy:1,done:true});
let prev=0;
for(let i=0;i<=1000;i++){
 const q=A.arrivalPose(A.duration*i/1000);
 const left=A.doorPanel(rect,-1,q.door),right=A.doorPanel(rect,1,q.door);
 assert.equal(left[0][0],340);assert.equal(right[0][0],660);
 assert.ok(left[1][0]>=prev&&left[1][0]<=right[1][0]);prev=left[1][0];
 assert.equal(left[1][0]+right[1][0],1000);
 assert.ok(q.camera===0||q.door===1);
 assert.ok(q.copy===0||q.camera>0);
}
assert.equal(prev,500);
for(const [w,h] of [[320,650],[375,752],[390,800],[1150,640],[1440,800]]){
 for(let i=0;i<=100;i++){
  const a=i/100, b=A.arrivalFrame(w,h,1536,1024,a);
  const screen=x=>w*(.5-a*.038)+(b.x+b.ww*x-w*.5)*(1-a*.112);
  const panel=[screen(.317),screen(.683)];
  assert.ok(panel[0]>w*.045&&panel[1]<w*.955,'visible hinges at '+w+'×'+h);
  assert.ok(b.y+b.hh*.145>=0&&b.y+b.hh*.868<=h,'visible roof and tires at '+w+'×'+h);
  const g=A.orbitGeometry(w,A.arrivalFrame(w,h,1536,1024,0),a);
  assert.ok(g.a>=0&&g.far<=w&&g.join>=g.a&&g.join<=g.far);
  if(a===1)assert.ok(g.rear<.001&&g.side>0);
 }
}
const runtime=fs.readFileSync('dist/assets/terminal-reel.js','utf8');
assert.match(runtime,/await ac\("\/assets\/arrival-flow\.js"\).*await ac\("\/assets\/cargo-sim-opening\.js/);
for(const lang of ['ka','en','ru'])assert.match(fs.readFileSync('dist/'+lang+'/index.html','utf8'),/terminal-reel\.js.*<template data-reel-fallback>|terminal-reel\.js/s);
console.log('Mirrored hinge anchors, synchronized closure, seam contact, lateral beat, delayed text reveal and locale wiring verified.');
