'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const F=require('../dist/assets/cargo-flow.js'),A=require('../dist/assets/arrival-flow.js');
const src=fs.readFileSync('dist/assets/cargo-sim-opening.js','utf8').replace("if(!(openingPhase||entry==='playing'||entryParked?arrival(w,h,intro||A.arrivalPose(A.duration)):leaving?depart(w,h,v.back?1-v.t:v.t,v.back):display(w,h,v)))return;","window.qa.push({entry,p:v.progress,name:v.name,leaving});");
function fixture({hash='',reduce=false,missing=false,hold=''}={}){
 let now=0,raf=[],loads=[],delayed=[],serial=0;
 const fns={},style=new Map(),dataset={},qa=[];
 const canvas={getContext:()=>({setTransform(){}}),width:0,height:0};
 const rig={clientWidth:375,clientHeight:640,dataset,querySelector:s=>s==='canvas'?canvas:null,querySelectorAll:()=>[],style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)},addEventListener:(s,n)=>fns[s]=n,classList:{add(){}}};
 const realm={
  window:{GGCargo:F,GGArrival:A,qa},devicePixelRatio:1,scrollY:0, location:{hash},performance:{now:()=>now},getComputedStyle:()=>({top:'0px'}),
  matchMedia:()=>({matches:reduce}),requestAnimationFrame:(f)=>(raf.push(f),++serial),addEventListener:(k,v)=>fns[k]=v,
  document:{hidden:false,addEventListener(){},querySelector:()=>({getBoundingClientRect:()=>({top:-realm.scrollY}),clientHeight:4640,querySelector:()=>rig,classList:{add(){}}})},
  Image:class{set src(p){(hold&&p.endsWith(hold)?delayed:loads).push(()=>{this.complete=true;if(missing&&p.endsWith('arrival.webp')){this.onerror();return}this.naturalWidth=this.naturalHeight=9;this.onload()})}}
 };
 vm.runInNewContext(src,realm);
 function tick(ms){now+=ms;loads.splice(0).forEach(x=>x());raf.splice(0).forEach(x=>x())}
 function scroll(y){realm.scrollY=y;fns.scroll();tick(16);tick(16)}
 return {tick,scroll,dataset,qa,style,release:()=>{loads.push(...delayed.splice(0));tick(16);},focus:()=>{fns.focusin();tick(16)}};
}
const t=fixture();t.tick(20);t.tick(20);
assert.equal(t.dataset.entry,'playing');assert.equal(t.style.get('--entry-copy'),0);
t.tick(4200);assert.ok(t.style.get('--entry-copy')>0);t.tick(800);assert.equal(t.dataset.entry,undefined);
t.scroll(52);assert.equal(t.qa.at(-1).leaving,true);t.scroll(1950);assert.equal(t.qa.at(-1).name,'shipload');t.scroll(0);assert.equal(t.dataset.entry,undefined);assert.equal(t.qa.at(-1).leaving,true);
const early=fixture();early.tick(16);early.tick(16);early.scroll(760);assert.equal(early.dataset.entry,undefined);assert.equal(early.qa.at(-1).name,'truckload');assert.equal(early.qa.at(-1).leaving,false);
const focus=fixture();focus.tick(16);focus.tick(16);focus.focus();assert.equal(focus.dataset.entry,undefined);
for(const param of [{hash:'#offices'},{reduce:true},{missing:true}]){
 const r=fixture(param);r.tick(16);r.tick(16);assert.equal(r.dataset.entry,undefined);assert.equal(r.qa.at(-1).name,'road');
}
console.log('Entry runs once at the top; early scroll, focus, deep links, reduced motion, and missing image all leave the existing site usable.');

const cold=fixture({hold:'reel-plane.webp'});
cold.tick(16);cold.tick(16);cold.scroll(3750);
assert.notEqual(cold.qa.at(-1)?.name,'air');
cold.release();
assert.equal(cold.qa.at(-1)?.name,'air');
console.log('Cold fast-scroll keeps the previous frame until the new scene vehicle is loaded.');
