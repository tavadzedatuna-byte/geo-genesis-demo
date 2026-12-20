import assert from 'node:assert/strict';
import fs from 'node:fs';
import {studioPose} from '../dist/assets/gg-unified-studio.mjs';
let s=-1;const seen=new Set();
for(let i=0;i<=10000;i++){
 const a=studioPose(i/10000);
 assert(a.scene>=s);s=a.scene;seen.add(s);
 for(const a0 of [a.t,a.lift,a.travel,a.hatch]) assert(a0>=0&&a0<=1);
 if(s===6)assert.equal(a.hatch,1);
 if(i%10===0)assert.deepEqual(a,studioPose(i/10000));
}
assert.equal(seen.size,7);
for(const cut of [.19,.32,.46,.59,.72,.87]){
 const left=studioPose(cut-1e-9),right=studioPose(cut);
 assert.equal(left.scene+1,right.scene);
 assert(left.t>.99999);assert.equal(right.t,0);
}
for(const l of ['ka','en','ru']){
 const html=fs.readFileSync('dist/'+l+'/index.html','utf8');
 assert(html.includes('/assets/terminal-reel.js?v=60'));
 assert(html.includes('/assets/gg-editorial-finish.css?v=60'));
}
console.log('Unified studio: seven ordered reversible scenes, closed air hatch before takeoff, three locales.');
for(let i=0;i<=1000;i++){
 const t=i/1000, pose=studioPose(.72+.15*t);
 if(t<=.71)assert.equal(pose.hatch,0,'Door must stay open until the pallet enters');
 if(t>=.96)assert.equal(pose.hatch,1,'Door must close before takeoff');
 if(t<=.21||t>=.79)assert.equal(pose.lift,0);
}
const live=fs.readFileSync('dist/assets/terminal-reel.js','utf8');
const main=live.slice(live.indexOf('function O0('));
assert.doesNotMatch(main,/mountStudio\(|roadShot\(|studio\(|drawImage\(|globalAlpha/);
assert.equal(main.match(/Iu\(c\)/g).length,1);
assert.equal(main.match(/Cu\(c\)/g).length,1);
assert.equal(main.match(/l.render\(c,u\)/g).length,1);
assert.match(main,/ggTrailerDoor=z.doors/);
assert.match(main,/depthRenderer\(e\)/);
