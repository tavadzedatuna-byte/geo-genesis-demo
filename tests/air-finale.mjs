import {makeSeaPass} from '../dist/assets/gg-vessel-motion.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const bundle=readFileSync('dist/assets/terminal-reel.js','utf8');
const standalone=readFileSync('dist/assets/air-finale.js','utf8');
const {extendAirScroll,airFinale}=await import('data:text/javascript;base64,'+Buffer.from(standalone).toString('base64'));
for(const [lang,contact] of [['ka','დაგვიკავშირდით'],['en',"Let's talk about your shipment"],['ru','Свяжитесь с нами']]){
 const html=readFileSync('dist/'+lang+'/index.html','utf8');
 assert.doesNotMatch(html,/<span class="dash"/);
 assert.ok(html.includes('id="contact"')&&html.includes(contact));
}
assert.match(readFileSync('dist/assets/brand-signature.css','utf8'),/section-heading::before\{content:none!important;display:none!important\}/);
const a=bundle.indexOf('function L0('), b=bundle.indexOf('var mr=new L;',a);
assert.ok(a>=0&&b>a);
const namespace={Math,makeSeaPass,wn:x=>Math.max(0,Math.min(1,x)),Me:(a,b,t)=>a+(b-a)*t};
Object.assign(namespace,{Et:(a,b,p)=>{const t=namespace.wn((p-a)/(b-a));return t*t*t*(t*(t*6-15)+10)},pr:(a,b,t)=>a.map((v,i)=>namespace.Me(v,b[i],t)),_n:(...a)=>a,ba:{x:-108,y:1.22,z:3.75},
 Ri:-5,si:615,wa:668,qe:550,de:53,ri:61,fr:{start:.338,end:.465,alignment:.83},Le:-315,sc:1.405,ic:1.5255,
 lu:[-5,1.22,3.75],cu:[-5,1.405,-15.3],hu:[615,1.405,-330.3],uu:[615,1.5255,-310],du:[668,1.5255,-310],fu:[668,1.04,-302],
 ec:()=>[],tc:(p,a,b)=>a,P0:[0,.19,.32,.48,.59,.72,.87,1],Hn:{height:2.896},
 Vn:{parkedX:772,aircraftZ:-302,rollAt:.897,loaderX:767,loaderZ:-299.45,groundY:1.15,sillY:3.095,alignAt:.831,pickupAt:.850,levelAt:.875,insideAt:.891}
});
vm.runInNewContext(bundle.slice(a,b)+';this.pose=bu;this.lens=Tu;',namespace);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>a.map(x=>x/Math.hypot(...a));
for(const [width,height,old,extra] of [[390,700,3340,660],[1360,820,4050,720]]){
 const length=old+extra;
 assert.ok(Math.abs(extendAirScroll((.5*old)/length,length,extra)-.5)<1e-10);
 for(let i=1;i<=100;i++)assert.ok(extendAirScroll(i/100,length,extra)>extendAirScroll((i-1)/100,length,extra));
 const answers=[];
 for(let j=0;j<=50;j++){
  const p=.944+j*(1-.944)/50, pose=namespace.pose(p);
  const base=namespace.lens(pose,width,height), f=airFinale(pose,base,false,[924,-351]);
  assert.deepEqual(airFinale(pose,base,true,[924,-351]).lens,base);
  const {eyes,target,fov,aspect}=f.lens;
  const forward=norm(sub(target,eyes)),right=norm(cross(forward,[0,1,0])),up=norm(cross(right,forward));
  const d=sub(f.position,eyes), depth=dot(d,forward), frame=depth*Math.tan(fov/2*Math.PI/180);
  assert.ok(depth>12&&depth<320,'subject remains in viewing range at '+p);
  assert.ok(Math.abs(dot(d,right)/(frame*aspect))<.88,'subject stays horizontally in frame at '+p);
  assert.ok(Math.abs(dot(d,up)/frame)<.82,'subject stays vertically in frame at '+p);
  answers.push({p,depth,position:f.position,rotation:f.rotation});
 }
 assert.ok(answers.at(-1).depth>3.5*answers[0].depth,'significant perspective shrink');
 assert.ok(answers.at(-1).position[1]>answers[0].position[1]+15);
 assert.ok(answers.at(-1).position[2]<answers[0].position[2]-180);
 assert.ok(answers.at(-1).rotation[1]>1);
}
console.log('Decorative heading rules absent in all three languages; aircraft remains in-frame and recedes on desktop and mobile lens, including reversible scroll.');
