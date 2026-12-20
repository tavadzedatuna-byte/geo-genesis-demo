'use strict';
const assert=require('node:assert/strict'),f=require('../dist/assets/cargo-flow.js');
const forward=['road','truckload','sea','shipload','rail','airport','air'];
assert.deepEqual(f.names,forward);
const midpoint=i=>(f.beats[i]+f.beats[i+1])/2;
let state=null;
for(let i=0;i<7;i++){
 state=f.frame(state,midpoint(i));
 assert.equal(state.name,forward[i]);assert.equal(state.back,false);
 assert.deepEqual(f.frame(state,state.progress),state);
}
state=f.frame(state,.99);
const landing=f.frame(state,.95);
assert.equal(landing.name,'air');assert.equal(landing.back,true);assert.ok(landing.t>0);
assert.equal(f.frame(landing,.91).t>landing.t,true);
state=landing;
const returnNames=[];
for(let i=6;i>=0;i--){
 state=f.frame(state,midpoint(i));
 returnNames.push(state.name);
 assert.equal(state.back,true);
 assert.equal(f.handoff(state.t,false).x>.4,true);
}
assert.deepEqual(returnNames,[...forward].reverse());
state=f.frame(state,0);
assert.deepEqual(state,{step:0,progress:0,t:1,name:'road',back:true});
assert.deepEqual(f.frame(null,0),{step:0,progress:0,t:0,name:'road',back:false});
const vals=[.09,.36,.51,.59,.74,.80,.92].map(x=>f.handoff(x,false));
assert.ok(vals[1].lift>vals[0].lift&&vals[5].lift<vals[2].lift);
assert.ok(vals[4].x>vals[2].x&&vals.at(-1).release>0);
for(const t of [.2,.37,.5,.64,.84]){
 const out=f.handoff(t,false),back=f.handoff(1-t,false);
 assert.ok(Math.abs(out.x+back.x-1)<1e-9);
 assert.ok(Math.abs(out.lift-back.lift)<1e-9);
}
console.log('Seven chapters each way; down truck→ship→rail→plane; up plane→rail→ship→truck with matching lift and set-down geometry.');

for(let i=1;i<f.beats.length-1;i++){
 const edge=f.beats[i], end=f.beats[i+1];
 let p=f.frame(null,edge);assert.equal(f.matchCut(p),1);
 p=f.frame(null,edge+(end-edge)*.06);
 assert.ok(f.matchCut(p)>0&&f.matchCut(p)<1);
 const back=f.frame({progress:end,back:true},p.progress);
 assert.equal(f.matchCut(p),f.matchCut(back));
 assert.equal(f.matchCut(f.frame(null,(end+edge)*.5)),0);
}
