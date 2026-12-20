'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');

const root=path.resolve('dist');
const mime={'.html':'text/html; charset=UTF-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{
 try{
  const route=new URL(req.url,'http://local.test').pathname;
  if(/^\/(ka|en|ru)\/[^/]+\.html$/.test(route)){
   return res.writeHead(307,{Location:route.replace(/index\.html$/,'').replace(/\.html$/,'')}).end();
  }
  const translated=/^\/(ka|en|ru)\/$/.test(route)?route+'index.html':
    /^\/(ka|en|ru)\/(about|contact|privacy|terms)$/.test(route)?route+'.html':route;
  const file=path.resolve(root,'.'+translated);
  if(!file.startsWith(root+path.sep))return res.writeHead(404).end();
  const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(bytes);
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
const frame=sel=>document.querySelector(sel)?.toDataURL();
const rig='.sim-rig';
const engine=process.argv[2]==='chromium'?'chromium':'webkit';
const layout=process.argv[3]||'phone';
const evidence=process.env.GG_QA_IMAGES;
const profile=layout==='phone'?{...devices['iPhone 13'], defaultBrowserType:undefined}:{viewport:{width:1150,height:760}};
const browsers={chromium,webkit};
const locales=['ka','en','ru'], pages=['about','contact','privacy','terms'];
const scenes=[[.055,'road'],[.18,'truckload'],[.32,'sea'],[.46,'shipload'],[.60,'rail'],[.78,'airport'],[.93,'air']];
async function moveJourney(page,u,name,dir){
 await page.evaluate(u=>{
  let a=document.querySelector('.sim-hero'),r=a.querySelector('.sim-rig');
  const base=a.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(r).top)||0);
  document.documentElement.style.scrollBehavior='auto';
  scrollTo(0,Math.max(0,base+(a.clientHeight-r.clientHeight)*u));
 },u);
 try{await page.waitForFunction(([n,d])=>{const k=document.querySelector('.sim-rig');return k.dataset.scene===n&&k.dataset.direction===d},[name,dir],{timeout:8000});}catch(e){console.error('scroll',u,name,dir,await page.evaluate(()=>({top:scrollY,rig:{...document.querySelector('.sim-rig').dataset}})));throw e;}
}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await browsers[engine].launch();
  const page=await browser.newPage(profile), errs=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errs.push(e.message));
  await page.goto(url+'/ka/index.html',{waitUntil:'domcontentloaded'});
  try{await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='playing',null,{timeout:7000});}catch(e){console.error('entry',engine,layout,errs,await page.evaluate(()=>{const y=document.querySelector('.sim-rig'),reel=document.querySelector('.sim-hero');return {scrollY,innerHeight,hidden:document.hidden,rig:{...y.dataset},classes:y.className,top:y.getBoundingClientRect().top,cssTop:getComputedStyle(y).top,reelTop:reel.getBoundingClientRect().top,span:reel.clientHeight-y.clientHeight,assets:performance.getEntriesByType('resource').length,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,global:!!window.GGCargo};}));throw e;}
  const opening=await page.evaluate(frame,'.sim-canvas');
  await page.waitForFunction(()=>document.querySelector('.sim-rig').hasAttribute('data-entry-parked'));
  assert.notEqual(opening,await page.evaluate(frame,'.sim-canvas'));
  assert.equal(await page.locator(rig).evaluate(e=>getComputedStyle(e).position),'sticky');
  const motorway=await page.locator(rig).evaluate(e=>parseFloat(getComputedStyle(e).top));
  const frames=new Set();
  for(const [u,n] of scenes){
   await moveJourney(page,u,n,'out');
   frames.add(await page.evaluate(frame,'.sim-canvas'));
   assert.equal(await page.locator('.film-caption .is-current').count(),1);
   const actualTop=await page.locator(rig).evaluate(e=>e.getBoundingClientRect().top);assert.ok(Math.abs(actualTop-motorway)<5,`sticky ${n}: expected ${motorway} got ${actualTop}`);
  }
  assert.equal(frames.size,7);
  await moveJourney(page,.28,'sea','back');
  const cut=await page.evaluate(frame,'.sim-canvas');
  await moveJourney(page,.25,'truckload','back');
  await moveJourney(page,.28,'sea','out');
  assert.ok(await page.evaluate(frame,'.sim-canvas')===cut,'pixels at the same scroll coordinate must match in both directions');
  await moveJourney(page,.93,'air','out');
  for(const [u,n] of scenes.slice(0,-1).reverse())await moveJourney(page,u,n,'back');
  await moveJourney(page,.93,'air','out');
  await page.locator('.sim-restart').click();
  await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='playing'&&scrollY<140);
  await page.waitForFunction(()=>document.querySelector('.sim-rig').hasAttribute('data-entry-parked'));
  console.log(engine,layout,'home: opening, seven moving stages, reverse scroll, sticky canvas and restart');
  await page.locator('.atlas-mode[data-mode="sea"]').click();
  assert.equal(await page.locator('.office-atlas').getAttribute('data-mode'),'sea');
  const unique=new Set();
  for(const l of locales)for(const dest of pages){
   await page.goto(url+'/'+l+'/'+dest+'.html',{waitUntil:'domcontentloaded'});
   await page.locator('.gg-resource-film.is-rendered').waitFor();
   const img=await page.evaluate(frame,'.gg-resource-film canvas');if(l==='ka')unique.add(img);
   try{await page.waitForFunction(img=>document.querySelector('.gg-resource-film canvas').toDataURL()!==img,img,{timeout:6000});}catch(e){console.error('chapter',l,dest,errs);throw e;}
   assert.equal(await page.locator('.gg-resource-title').count(),1);
   assert.equal(await page.locator('.resource-wrap h1').getAttribute('data-motion-cover'),dest);
   assert.equal(await page.locator('.resource-nav a[aria-current=page]').count(),1);
   assert.equal(await page.locator('.resource-nav a').count(),4);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.ok((await page.locator('.resource-wrap>p').count())>0);
   if(evidence&&l==='ka')await page.screenshot({path:path.join(evidence,layout+'-'+dest+'.png')});
  }
  assert.equal(unique.size,4);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url+'/ka/index.html',{waitUntil:'domcontentloaded'});
  await page.locator('.sim-play-opening').waitFor();
  assert.notEqual(await page.locator('.sim-rig').getAttribute('data-entry'),'playing');
  await page.locator('.sim-play-opening').tap({timeout:5000}).catch(()=>page.locator('.sim-play-opening').click());
  await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='playing');
  const mobileReplay=await page.evaluate(frame,'.sim-canvas');
  await page.waitForFunction(()=>document.querySelector('.sim-rig').hasAttribute('data-entry-parked'));
  assert.notEqual(mobileReplay,await page.evaluate(frame,'.sim-canvas'));
  await page.goto(url+'/ka/about.html');
  assert.equal(await page.locator('.gg-resource-film').isVisible(),false);
  assert.equal(await page.locator('.gg-resource-title').isVisible(),true);
  await page.emulateMedia({reducedMotion:'no-preference'});
  // The opener can load very late on an iPhone; neither the timer nor
  // a missing bridge image may permanently cancel it.
  let freeYard;
  const yardBarrier=new Promise(r=>{freeYard=r;});
  const slow=async route=>{await yardBarrier;await route.continue();};
  await page.route('**/journey-arrival-yard.webp',slow);
  await page.goto(url+'/ka/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='waiting');
  assert.equal(await page.locator('.sim-play-opening').isVisible(),true);
  await new Promise(r=>setTimeout(r,5700));
  assert.equal(await page.locator('.sim-rig').getAttribute('data-entry'),'waiting');
  freeYard();
  await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='playing');
  await page.waitForFunction(()=>document.querySelector('.sim-rig').hasAttribute('data-entry-parked'));
  await page.unroute('**/journey-arrival-yard.webp',slow);
  await page.route('**/valley-viaduct.webp',route=>route.abort());
  await page.goto(url+'/ka/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('.sim-rig').dataset.entry==='playing');
  await page.waitForFunction(()=>document.querySelector('.sim-rig').hasAttribute('data-entry-parked'));
  await page.route('**/journey-arrival.webp',route=>route.abort());
  await page.goto(url+'/ka/index.html',{waitUntil:'domcontentloaded'});
  await page.locator('.hero.sim-static').waitFor({timeout:9000});
  assert.ok(await page.locator('.hero').evaluate(e=>e.clientHeight<innerHeight+40));
  assert.equal(errs.length,0,errs.join('\n'));
  console.log(engine,layout,'12 distinct pages: moving illustrations, links, no overflow; reduced motion and homepage fallback');
  await page.close();
 }finally{if(browser)await browser.close();server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
