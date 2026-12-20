import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const bundle=readFileSync('dist/assets/terminal-reel.js','utf8');
const start=bundle.indexOf('function xu('), end=bundle.indexOf('const ggSeaPass=',start);
assert.ok(start>=0&&end>start);
const play=vm.runInNewContext(bundle.slice(start,end)+';ggReelPlayhead',{
 rc:.144,wn:p=>Math.min(1,Math.max(0,p)),Et:(a,b,p)=>{const t=Math.min(1,Math.max(0,(p-a)/(b-a)));return t*t*(3-2*t);}
});
const sweep=Array.from({length:1001},(_,i)=>i/1000);
const forwards=sweep.map(p=>play(p,false)),reverse=sweep.slice().reverse().map(p=>play(p,false));
assert.deepEqual(forwards,reverse.reverse());
assert.equal(forwards[0].door,0);
assert.equal(forwards[0].orbit,0);
assert.equal(forwards.at(-1).door,1);
assert.equal(forwards.at(-1).orbit,1);
assert.ok(forwards.every((r,i)=>!i||r.door>=forwards[i-1].door&&r.orbit>=forwards[i-1].orbit));
assert.match(bundle,/ggReelPlayhead\(Q\.p,!!o\)/);
assert.doesNotMatch(bundle,/\(Y-q\)\/4900|\(Y-B\)\/5500/);
const fallback=readFileSync('dist/assets/cargo-sim-opening.js','utf8');
assert.match(fallback,/openingPhase\?A\.arrivalPose\(raw\/openingEnd\*A\.duration\)/);
assert.match(fallback,/entry=!scrollOnly/);
const map=readFileSync('dist/assets/office-atlas.js','utf8');
assert.match(map,/getPointAtLength\(t\.length\*v\)/);
assert.doesNotMatch(map,/track>=\.98|focusStarted|now-started/);
console.log('Opening, world transition, fallback and office map use scroll position, not elapsed time.');
