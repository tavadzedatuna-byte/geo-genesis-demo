'use strict';
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const source=readFileSync('dist/assets/cinematic.js','utf8');
async function example(width, reduce, bad){
 const height=width>680?760:690, stageH=height-60, range=1200;
 let y=0;
 const tasks=[], on={}, props={};
 const reduced={matches:reduce,addEventListener(){}};
 const img=(w,h,breaks=false)=>({complete:!breaks,naturalWidth:breaks?0:w,naturalHeight:h,decode:()=>breaks?Promise.reject(new Error('broken asset')):Promise.resolve()});
 const node={querySelector:k=>k==='.gg-plate'?img(1500,340):img(970,220,bad)};
 const truck=img(1700,550), valley=img(1536,1024), crane={dataset:{step:'0'}};
 const wrap={
  style:{setProperty(){}},
  clientHeight:range+stageH,getBoundingClientRect:()=>({height:range+stageH,top:60-y}),
  querySelector:()=>stage,
  classList:{toggle(k,on){wrap.ready=on}}
 };
 const stops=Array.from({length:5},()=>({style:{setProperty(){}}}));
 const stage={
  clientHeight:stageH,getBoundingClientRect:()=>({width,height:stageH}),
  style:{setProperty:(key,v)=>props[key]=v},
  querySelector:(k)=>k==='.gg-valley'?valley:k==='.gg-truck img'?truck:k==='.gg-transfer'?crane:k.startsWith('[data-journey')?node:null,
  querySelectorAll:()=>stops
 };
 const context={document:{querySelector:k=>k==='.hero'?wrap:null,querySelectorAll:()=>[],addEventListener(){}},location:{hash:''},innerHeight:height,getComputedStyle:()=>({top:'60px'}),matchMedia:()=>reduced,addEventListener:(k,fn)=>(on[k]||=[]).push(fn),requestAnimationFrame:fn=>tasks.push(fn)};
 const drain=()=>{while(tasks.length)tasks.shift()()};
 const scroll=p=>{y=p*range;on.scroll.forEach(f=>f());drain();};
 runInNewContext(source,context);
 for(let i=0;i<6;i++)await Promise.resolve();
 drain();
 if(reduce||bad){scroll(.7);assert.ok(!wrap.ready);return;}
 assert.equal(wrap.ready,true);
 const snap=p=>{scroll(p);return {...props};};
 for(const [k,a,b] of [['truck',.12,.23],['ship',.39,.49],['train',.61,.73],['plane',.84,.93]]){
  const x='--gg-'+k+'-x', s=snap(a), e=snap(b);
  assert.ok(parseFloat(e[x])>parseFloat(s[x]),k+' moves right');
  assert.deepEqual(snap(a),s,k+' can rewind');
  if(k==='plane')assert.ok(parseFloat(e['--gg-plane-y'])<parseFloat(s['--gg-plane-y']),'aircraft climbs');
 }
 for(const [step,a,b] of [[1,.228,.373],[2,.469,.62],[3,.715,.866]]){
  const at=t=>snap(a+(b-a)*t);
  const early=at(.19);assert.equal(crane.dataset.step,String(step));
  const lifted=at(.39);assert.ok(parseFloat(lifted['--gg-cargo-y'])<parseFloat(early['--gg-cargo-y']));
  const dropped=at(.83);assert.ok(parseFloat(dropped['--gg-cargo-x'])>parseFloat(lifted['--gg-cargo-x']));
  assert.ok(parseFloat(dropped['--gg-cargo-y'])>parseFloat(lifted['--gg-cargo-y']));
  assert.equal(dropped['--gg-uld'],step===3?1:0);
  const dep=at(.96);assert.ok(parseFloat(dep['--gg-target-move'])>0);
  assert.ok(parseFloat(dep['--gg-cargo-x'])>parseFloat(dropped['--gg-cargo-x']));
  assert.equal(dep['--gg-cargo-contact'],1);
  assert.deepEqual(at(.39),lifted);
 }
 for(const [scene,p] of [['road',.19],['sea',.44],['rail',.67],['air',.91]])assert.equal(snap(p)['--gg-label-'+scene],1,scene+' label');
}
Promise.all([example(375,false,false),example(1348,false,false),example(375,true,false),example(890,false,true)]).then(()=>console.log('Vehicle positions reverse at both widths; all captions, three lift-and-set sequences, air container conversion, reduced motion and asset fallback passed')).catch(e=>{console.error(e);process.exitCode=1});
