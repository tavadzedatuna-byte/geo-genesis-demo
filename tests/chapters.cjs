'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const code=fs.readFileSync('dist/assets/chapters.js','utf8');
function exercise(pathname,reduced){
 const nodes=new Map(), events=new Map(), raf=[];
 const motion={matches:reduced,addEventListener(){}};
 class E{
  constructor(tag='div'){this.tag=tag;this.attrs={};this.children=[];this.props={};this.style={setProperty:(k,v)=>this.props[k]=v};this.classes=new Set();this.classList={add:k=>this.classes.add(k),toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k)};this.dataset={};this.top=320;this.scrollHeight=4000;this.handlers={};}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  append(...a){this.children.push(...a)}
  after(x){this.afterNode=x}
  before(x){this.beforeNode=x}
  querySelector(k){return nodes.get(k)||null}
  querySelectorAll(k){if(k==='.motion-node')return this.children.filter(x=>x.attrs.class==='motion-node');if(k==='.office-grid article')return this.cards||[];return []}
  getTotalLength(){return 100}
  getPointAtLength(p){return{x:p,y:p/2}}
  getBoundingClientRect(){return {top:this.top,bottom:this.top+330,height:330}}
  matches(){return !!this.focused}
  addEventListener(k,f){this.handlers[k]=f}
 }
 const html=new E();
 const main=pathname.endsWith('index.html');
 for(const key of main?['#about','#cargo-types','#services','#offices','.section-heading','#quote-form']:['.resource-wrap>h1'])nodes.set(key,new E());
 if(main){const off=nodes.get('#offices');off.cards=Array.from({length:8},()=>new E());nodes.set('.office-photo',new E());}
 const doc={documentElement:html,querySelector:k=>nodes.get(k)||null,querySelectorAll:()=>[],createElement:tag=>new E(tag),createElementNS:(_ns,tag)=>new E(tag)};
 class IO{observe(){} unobserve(){}}
 const ctx={document:doc,location:{pathname},matchMedia:()=>motion,innerHeight:800,scrollY:0,requestAnimationFrame:fn=>raf.push(fn),addEventListener:(k,fn)=>events.set(k,fn),IntersectionObserver:IO,window:{IntersectionObserver:IO}};
 const drain=()=>{while(raf.length)raf.shift()()};
 vm.runInNewContext(code,ctx);
 drain();
 if(!main){
  const cover=nodes.get('.resource-wrap>h1'), variant=pathname.split('/').at(-1).split('.')[0];
  assert.equal(cover.dataset.motionCover,variant);
  assert.ok(cover.classes.has('motion-cover-ready'));
  assert.equal(cover.children[0].attrs['aria-hidden'],'true');
  assert.equal(cover.children[0].props['--draw'],'1.000');
  return;
 }
 const service=nodes.get('#services'), svg=service.children[0], dot=svg.children.at(-1);
 const ribbon=nodes.get('.section-heading').afterNode;
 assert.equal(ribbon.children[0].querySelectorAll('.motion-node').length,8);
 const card=nodes.get('#offices').cards[0];card.handlers.pointerenter();
 assert.ok(ribbon.children[0].querySelectorAll('.motion-node')[0].classes.has('is-inspected'));
 card.handlers.pointerleave();
 assert.ok(!ribbon.children[0].querySelectorAll('.motion-node')[0].classes.has('is-inspected'));
 if(reduced){assert.equal(svg.props['--draw'],undefined);return;}
 const start=Number(svg.props['--draw']);assert.ok(start>0&&start<1);
 service.top=-50;ctx.scrollY=250;events.get('scroll')();drain();
 assert.ok(Number(svg.props['--draw'])>start);
 assert.ok(dot.attrs.cx>0);
 assert.ok(html.props['--site-travel']>0);
 service.top=320;events.get('scroll')();drain();
 assert.equal(Number(svg.props['--draw']),start);
 const form=nodes.get('#quote-form');form.focused=true;form.handlers.focusin();
 assert.ok(Number(form.children[0].props['--draw'])>=.83);
}
for(const l of ['ka','en','ru'])for(const page of ['index','about','contact','privacy','terms'])for(const reduced of [false,true])exercise('/'+l+'/'+page+'.html',reduced);
console.log('30 motion checks: page chapters, office hover, focus, scroll reversal and reduced-motion branches');
