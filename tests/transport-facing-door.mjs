import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const raw=readFileSync('dist/assets/air-finale.js');
const {airDoorTiming:t,airDoorPose,facingTurn,bayDock,advanceFacing}=await import('data:text/javascript;base64,'+raw.toString('base64'));
assert.equal(airDoorPose(t.openFrom).open,0);
assert.equal(airDoorPose(t.loaded).open,1);
assert.ok(airDoorPose((t.loaded+t.closeAt)/2).open>.4&&airDoorPose((t.loaded+t.closeAt)/2).open<.6);
assert.equal(airDoorPose(t.closeAt).closed,true);
assert.ok(t.loaded<t.closeAt&&t.closeAt<t.roll&&t.roll<t.lift);
const f=require('../dist/assets/cargo-flow.js');
let closedBeforeDeparture=false;
for(let i=430;i<=1000;i++){
 const q=f.airPose(i/1000);
 if(q.door>0)assert.equal(q.inside,1,'The fallback hatch only moves after the pallet clears the sill');
 if(i<1000&&q.door===1)closedBeforeDeparture=true;
}
assert.ok(closedBeforeDeparture);
const css=readFileSync('dist/assets/gg-editorial-finish.css','utf8');
assert.doesNotMatch(css,/transform:scaleX\(-1\)/);
for(const [p,k] of [[.12,'road'],[.4,'sea'],[.655,'rail'],[.951,'air']]){
 assert.equal(facingTurn(p,false)[k],0);
 assert.equal(facingTurn(p,true)[k],Math.PI);
 assert.ok(Math.cos(facingTurn(p,true)[k]-Math.PI)>.999);
}
for(const [p,key] of [[.191,'road'],[.338,'sea'],[.594,'rail'],[t.roll,'air']]){
 const before=facingTurn(p-.00001,true),after=facingTurn(p+.00001,true);
 assert.equal(before[key],after[key],'vehicle heading stays latched through stop');
}
assert.ok(t.roll-t.closeAt<.005,'hatch begins opening nearly immediately when backing through the parked frame');
const front=bayDock(1),reverse=bayDock(-1);
assert.deepEqual([-reverse.x,-reverse.z],[front.x,front.z],'reverse bay aligns with the same loader in world coordinates');
assert.ok(advanceFacing(0,true,16)>0 && advanceFacing(0,true,16)<1);
assert.equal(advanceFacing(1,true,16),1);
const terminal=readFileSync('dist/assets/terminal-reel.js','utf8');
// The 747 never turns round: rewinding pushes it back nose-forward and the single forward door stays on the loader side.
assert.match(terminal,/A\.userData\.airHatch\(Wt,!1\)/);
assert.doesNotMatch(terminal,/ggFlight\.rotation\[1\]\+ggTurn\.air/);
assert.match(terminal,/insideAt:airDoorTiming\.loaded,rollAt:airDoorTiming\.roll/);
console.log('Facing follows transport direction without flipping the shot. Door closure is preserved.');
