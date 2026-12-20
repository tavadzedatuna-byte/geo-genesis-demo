'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const F=require('../dist/assets/cargo-flow.js');
const modes={
 ka:['სახმელეთო გადაზიდვა','საზღვაო გადაზიდვა','სარკინიგზო გადაზიდვა','საჰაერო გადაზიდვა'],
 en:['Road freight','Sea freight','Rail freight','Air freight'],
 ru:['Автоперевозки','Морские перевозки','Железнодорожные перевозки','Авиаперевозки']
};
const sections=['home','about','services','cargo-types','advantages','offices','quote','contact','privacy'];
for(const [lang,types] of Object.entries(modes)){
 for(const file of ['index','about','contact','privacy','terms']){
  const html=fs.readFileSync(path.resolve('dist',lang,file+'.html'),'utf8');
  assert.match(html,/editorial-cut\.css/);
  assert.doesNotMatch(html,/<(?:video|audio|track)(?:\s|>)/i);
  for(const [,asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)){
   assert.ok(fs.existsSync(path.resolve('dist',new URL(asset,'https://test.invalid').pathname.slice(1))),asset);
  }
  if(file!=='index')continue;
  const hero=html.slice(html.indexOf('id="home"'),html.indexOf('id="about"'));
  const labels=JSON.parse(hero.match(/data-labels='([^']+)'/)[1]);
  const approved=lang==='ru'?['Автомобильные перевозки',...types.slice(1)]:types;
  assert.deepEqual(labels,[0,1,1,2,2,3,3].map(i=>approved[i]));
  const captions=hero.slice(hero.indexOf('film-caption'),hero.indexOf('<div class="film-meter"'));
  const t=captions.replace(/<[^>]+>/g,' ').replace(/film-caption"[^>]*>/,'').replace(/film-caption"[^>]*>/,'');
  assert.equal((captions.match(/data-sim-label=/g)||[]).length,7);
  for(const type of types)assert.ok(t.includes(type));
  const inner=captions.slice(captions.indexOf('<span')).replace(/<[^>]+>/g,' ').trim();
  let leftover=inner;
  for(const type of types)leftover=leftover.split(type).join('');
  assert.equal(leftover.trim(),'');
  assert.match(hero,/class="gg-intro">[^\n]*?href="#quote"/);
  let last=-1;
  for(const sec of sections){const idx=html.indexOf('id="'+sec+'"');assert.ok(idx>last,sec);last=idx;}
 }
}
for(const [name,ports] of Object.entries(F.ports)){
 for(let i=0;i<=100;i++){
  const a=F.isoPose(name,i/100),p=F.boxProjection(a.x,a.y,a.width,a.height,a.angle,a.depth);
  for(let j=0;j<4;j++){
   assert.equal(p.foot[j].length,2);assert.ok(p.foot[j].every(Number.isFinite));
  }
  assert.ok(Math.abs(Math.hypot(p.front[1][0]-p.front[0][0],p.front[1][1]-p.front[0][1])-a.width)<1e-8);
  assert.ok(Math.hypot(p.top[1][0]-p.top[2][0],p.top[1][1]-p.top[2][1])>0);
 }
}
console.log('15 pages, 3 languages, one layout system, transport names only, complete rigid containers, referenced local assets.');
