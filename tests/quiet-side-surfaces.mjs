import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accentEnvelope,paintSideSurfaces} from '../dist/assets/gg-side-surfaces.mjs';
const radius=83,poses=[0,.25,.5,.75,1,1.25].map(p=>accentEnvelope(400+p*radius,400,radius));
assert.ok(poses.every((a,i)=>i===0||a<=poses[i-1]));
assert.deepEqual([poses[0],poses[2],poses[4],poses[5]],[1,.5,0,0]);
assert.equal(accentEnvelope(320,305,radius,.6),accentEnvelope(290,305,radius,.6));
const s=readFileSync('dist/assets/gg-side-surfaces.mjs','utf8');
assert.match(s,/const ink=\(a\)=>'rgba\(97,125,146,/);
assert.doesNotMatch(s,/#[0-9a-f]{6}/i);
assert.match(s,/actors=state.handoff/);
console.log('One subdued palette; local accents fade both ways and the continuous path stays visible.');



const synthetic={samples:[{x:35,y:0,dist:0},{x:35,y:1000,dist:1000}],end:{dist:1000}};
const calls=[];
const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},setLineDash(){},
 createRadialGradient(...coords){calls.push(['gradient',...coords]);return {addColorStop(...stop){calls.push(stop)}}},
 fillRect(...rect){calls.push(rect)},stroke(){calls.push([this.strokeStyle,this.lineWidth])}};
const render=(handoff,direction,mobile)=>{
 calls.length=0;
 paintSideSurfaces(ctx,synthetic,190,420,mobile,{n:{dist:400},handoff,direction});
 return calls.slice();
};
for(const mobile of [true,false]){
 const plane=render({kind:3,t:null},1,mobile);
 const size=mobile?.78:1, first=mobile?336:312;
 const sign=Math.round(first/24)%2?1:-1;
 const x=35-sign*8.1*size;
 assert.deepEqual(plane[2],['gradient',x,first-190,0,x,first-190,11*size]);
 assert.ok(plane.length>25);
 for(const direction of [-1,1])for(const kind of [0,1,3]){
  const result=render({kind,t:null},direction,mobile);
  assert.deepEqual(result.slice(0,plane.length),plane);
  if(kind<2)assert.ok(result.length>plane.length);
  assert.deepEqual(
   render({t:.5,one:{kind,pos:360,alpha:.67},two:{kind:3,pos:441,alpha:.83}},direction,mobile),
   render({t:.5,one:{kind,pos:360,alpha:.67},two:{kind:3,pos:441,alpha:.83}},1,mobile)
  );
 }
 const train=render({kind:2,t:null},1,mobile);
 assert.deepEqual(train.slice(0,plane.length),plane);
 assert.deepEqual(render({kind:2,t:null},-1,mobile),train);
 const extras=train.slice(plane.length);
 assert.ok(extras.length>20);
 assert.ok(extras.every(([color,w])=> /^rgba\(97,125,146,/.test(color)&&Number(color.split(',').at(-1).slice(0,-1))<=.21&&w<=.9));
 const ghost={kind:2,pos:360,alpha:0};
 assert.deepEqual(
  render({t:.5,one:ghost,two:{kind:3,pos:441,alpha:.83}},1,mobile),
  render({t:.5,one:{...ghost,kind:3},two:{kind:3,pos:441,alpha:.83}},1,mobile)
 );

}
