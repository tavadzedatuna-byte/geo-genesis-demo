import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSeaPass} from '../dist/assets/gg-vessel-motion.mjs';
import {buildRoute,traceSlice,vehicleMix} from '../dist/assets/gg-scroll-geometry.mjs';
import {trailerReverseDoor,reverseRearLens} from '../dist/assets/air-finale.js';
const from=.338,to=.465;
const sea=makeSeaPass({start:from,end:to,fromX:-5,toX:615,fromZ:-15.3,toZ:-330.3});
for(let i=1;i<500;i++){
 const p=from+(to-from)*i/500,s=sea.pose(p),u=sea.pose(p-1e-6),v=sea.pose(p+1e-6);
 const span=Math.hypot(v.sx-u.sx,v.sz-u.sz);
 for(const back of [false,true]){
  const yaw=s.shipYaw+(back?Math.PI:0),d=back?-1:1;
  const forwardX=Math.cos(yaw),forwardZ=-Math.sin(yaw);
  const dot=d*(forwardX*(v.sx-u.sx)+forwardZ*(v.sz-u.sz))/span;
  assert.ok(dot>.9998,'the bow matches the direction of travel at sea');
  const [stern,tail]=sea.wake(p,back),behind=forwardX*(tail[0]-stern[0])+forwardZ*(tail[1]-stern[1]);
  assert.ok(behind<1e-5,'the wake starts aft of the stern');
 }
}
assert.equal(sea.pose(from).sx,-5);
assert.equal(sea.pose(to).sz,-330.3);
assert.equal(trailerReverseDoor(.071),0);
assert.ok(trailerReverseDoor(.040)>0);
assert.equal(trailerReverseDoor(0),Math.PI*.56);
const b=[22,0,2],camera={eyes:[1,3,3],target:[15,2,2],fov:40};
assert.deepEqual(reverseRearLens(camera,b,.20,Math.PI),camera);
const cameraAtDoors=reverseRearLens(camera,b,0,Math.PI);
assert.ok(cameraAtDoors.eyes[0]>b[0]&&cameraAtDoors.target[0]>b[0]);
const rows=[{top:80,bottom:670},{top:790,bottom:1400},{top:1520,bottom:2410}];
const route=buildRoute([{x:34,y:0},{x:34,y:1200},{x:367,y:1200},{x:367,y:2500}],38);
for(const back of [1,-1]){
 const parts=traceSlice(route,600,back);
 assert.ok(parts.length>5&&parts.every(x=>x.x===34));
 assert.ok(Math.abs(parts.at(-1).y-parts[0].y-104)<1e-9);
}
let previous=0;
for(let y=80;y<2510;y++){
 const result=vehicleMix(rows,[3,0,2],y);
 assert.ok(Math.abs(result.reduce((a,b)=>a+b.weight,0)-1)<1e-9);
 if(result.length>1){
  const t=result[1].weight;assert.ok(t>=0&&t<=1);
  const last=vehicleMix(rows,[3,0,2],y-1).find(x=>x.index===result[1].index)?.weight??0;
  assert.ok(Math.abs(t-last)<.025);
 }
}
assert.match(readFileSync('dist/assets/cargo-sim-opening.js','utf8'),/const start=Math.max\(0,naturalStart\)/,'sticky header cannot clip the opening frame');
console.log('Both ship directions, correct wake, trailer rear opening and uninterrupted path/vehicle blend verified.');
