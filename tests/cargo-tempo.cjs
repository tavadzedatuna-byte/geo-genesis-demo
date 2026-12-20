'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const F=require('../dist/assets/cargo-flow.js');
const css=fs.readFileSync('dist/assets/cargo-sim-opening.css','utf8');
const limits=[...css.matchAll(/--reel-span:clamp\((\d+)px,(\d+)svh,(\d+)px\)/g)].map(a=>a.slice(1).map(Number));
assert.equal(limits.length,2);
const prev=[[1740,254,2580],[1460,207,1810]],old=[0,.115,.275,.395,.555,.668,.886,1];
const span=(q,h)=>Math.min(q[2],Math.max(q[0],q[1]*h/100));
for(const [i,w,h] of [[0,1150,700],[0,1600,900],[1,320,620],[1,390,760],[1,430,915]]) {
 const cur=span(limits[i],h),prior=span(prev[i],h);
 assert.ok(cur>=prior*1.34,`${w}: overall speed`);
 for(let j=0;j<7;j++){
  const px=(F.beats[j+1]-F.beats[j])*cur,pOld=(old[j+1]-old[j])*prior;
  assert.ok(px>=pOld*1.18,`${w}: ${j} ${px} vs ${pOld}`);
  if([1,3,5].includes(j))assert.ok(px>=pOld*1.34);
  const v=(F.beats[j]+F.beats[j+1])/2;
  assert.deepEqual(F.frame(F.frame(null,v),v),F.frame(null,v));
 }
}
console.log('Five viewport sizes: every scene gets >=18% more scroll, transfers >=34%; a held scroll position does not move.');
