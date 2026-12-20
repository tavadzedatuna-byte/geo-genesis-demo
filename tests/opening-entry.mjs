import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function scenario(source,{hash='',navigation='reload',touch=false,persisted=false}={}){
 const hooks={},frames=[],calls=[],root={dataset:{},style:{}};
 const ctx={location:{hash},performance:{getEntriesByType:()=>[{type:navigation}]},history:{scrollRestoration:'auto'},document:{documentElement:root},
  scrollY:8700,addEventListener:(name,fn)=>hooks[name]=fn,removeEventListener:(name)=>delete hooks[name],requestAnimationFrame:(fn)=>frames.push(fn),
  scrollTo:(x,y)=>{calls.push([x,y]);ctx.scrollY=y;}
 };
 vm.runInNewContext(source,ctx);
 if(hooks.pageshow){
  // Simulate a browser trying to restore the ending while loading.
  ctx.scrollY=6200;
  if(touch)hooks.touchstart();
  hooks.pageshow({persisted});
  frames.forEach(fn=>fn());
 }
 return {y:ctx.scrollY,root,calls,restoration:ctx.history.scrollRestoration};
}
for(const lang of ['ka','en','ru']){
 const html=readFileSync('dist/'+lang+'/index.html','utf8');
 const code=html.match(/<script data-gg-opening-start>([\s\S]*?)<\/script>/)[1];
 assert.ok(html.indexOf('data-gg-opening-start')<html.indexOf('terminal-reel.js'));
 for(const nav of ['navigate','reload'])assert.equal(scenario(code,{navigation:nav}).y,0);
 assert.equal(scenario(code,{hash:'#quote'}).y,8700);
 assert.equal(scenario(code,{navigation:'back_forward'}).y,8700);
 assert.equal(scenario(code,{touch:true}).y,6200);
 assert.equal(scenario(code,{persisted:true}).y,6200);
 assert.equal(scenario(code).restoration,'auto');
}
console.log('Fresh navigation and reload start at the first frame, anchors and user movement are respected.');
