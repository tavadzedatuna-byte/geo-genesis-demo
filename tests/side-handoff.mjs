import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import meta from '../dist/assets/gg-side-studio-registration.mjs';
import {buildRoute,routeAround,positionAt} from '../dist/assets/gg-scroll-geometry.mjs';
import {handoffPlan,handoffAt,routeAtDistance} from '../dist/assets/gg-side-handoff.mjs';
for(const width of [320,360,390,430,768,1360]){
 const lane=Math.min(115,Math.max(72,width*.13))*.52;
 const ids=['about','services','cargo-types','advantages','offices','quote','contact'];
 const rows=ids.map((id,i)=>({id,top:700+i*760,bottom:1340+i*760,side:i%2?'left':'right'}));
 const route=buildRoute(routeAround(rows,{left:lane,right:width-lane},{entryY:rows[4].top+175,exitY:rows[4].bottom-35},rows.at(-1).bottom+1800),width<600?31:60);
 const plan=handoffPlan(rows,route,width);
 assert.equal(plan.length,3);
 assert.deepEqual(plan.map(p=>[p.from,p.to]),[[0,1],[1,2],[2,3]]);
 assert.equal(handoffAt(plan,0).kind,0);
 assert.equal(handoffAt(plan,route.end.dist).kind,3);
 for(const slot of plan){
  const begin=slot.d-slot.radius,end=slot.d+slot.radius;
  const before=handoffAt(plan,begin),after=handoffAt(plan,end),middle=handoffAt(plan,slot.d);
  assert.equal(before.kind,slot.from);
  assert.equal(after.kind,slot.to);
  assert.equal(middle.one.alpha,1);assert.equal(middle.two.alpha,1);
  assert.ok(middle.one.pos<middle.two.pos&&middle.lift>.99&&Math.abs(middle.carry-.5)<1e-12);
  const a=routeAtDistance(route,middle.one.pos),b=routeAtDistance(route,middle.two.pos);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>87,'port arrangement stays separated');
  let lastT=-1;
  for(let i=1;i<100;i++){
   const d=begin+(end-begin)*i/100,state=handoffAt(plan,d);
   assert.ok(state.t>=lastT);
   assert.ok(state.one.alpha+state.two.alpha>=.999,'always a fully present carrier or pair');
   assert.ok(state.one.pos<=state.two.pos);
   lastT=state.t;
  }
 }
}

assert.deepEqual(meta.tile,[300,222]);
for(const m of ['down','up']){
 assert.equal(meta.anchor[m].length,95);
 assert.ok(meta.anchor[m].every(v=>v.length===2&&v.every(x=>Math.abs(x)<124)));
 const file=readFileSync('dist/assets/gg-side-studio-'+m+'.webp');
 assert.ok(file.length<430000&&file.subarray(8,12).toString()==='WEBP');
}
console.log('Three non-repeating handoff windows, no alpha gap, sections kept, and both optimized orientation sheets verified.');

const journey=readFileSync('dist/assets/gg-scroll-journey.mjs','utf8');
const shadow=journey.match(/function pieceShadow[\s\S]+?(?= function locateDeck)/)[0];
const [sx,sy]=shadow.match(/ctx\.scale\(([\d.]+),([\d.]+)\)/).slice(1).map(Number);
assert.ok(sx<=.55&&sx>=.45&&sy<=.18);
assert.match(journey,/pieceShadow\(x,y\+3,108\*scale,alpha\)/);
assert.match(journey,/pieceShadow\(at\.x,at\.y-sy\+3,108\*scale,alpha\)/);
