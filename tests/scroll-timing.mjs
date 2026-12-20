import assert from 'node:assert/strict';
import {canvasTime,reelTime,follower} from '../dist/assets/gg-motion.mjs';
for(const schedule of [canvasTime,reelTime]){
 assert.equal(schedule(0),0);assert.equal(schedule(1),1);
 for(let i=1;i<=10000;i++){
  let dx=schedule(i/10000)-schedule((i-1)/10000);
  assert(dx>0&&dx<.00025);
 }
}
for(const fps of [30,60,120]){
 const track=follower(),queue=()=>{};
 let last=track(0,0,4500,queue);
 for(let frame=1;frame<=fps*2;frame++){
  let forward=frame<=fps;
  const v=track(forward?.68:.51,frame*1000/fps,4500,queue);
  if(forward)assert(v>=last&&v<=.68);
  else assert(v<=last&&v>=.51);
  last=v;
 }
 assert.equal(last,.51);
}
