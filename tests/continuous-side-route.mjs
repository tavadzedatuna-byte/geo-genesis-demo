import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildRoute,positionAt,routeAround,fullPageTail,turnHeading} from '../dist/assets/gg-scroll-geometry.mjs';
const lids=['about','services','cargo-types','advantages','offices','quote','contact'];
for(const width of [320,360,390,430,768,1348]){
 const lane=Math.min(115,Math.max(72,width*.13));
 const left=lane*.52,right=width-left;
 const rows=lids.map((id,i)=>({id,top:700+i*810,bottom:1350+i*810,side:i%2?'left':'right'}));
 const route=buildRoute(routeAround(rows,{left,right},{entryY:rows[4].top+200,exitY:rows[4].bottom-35}),width<600?31:60);
 const eps=2e-6;
 assert.ok(route.samples.every((p,i)=>p.x>=left-eps&&p.x<=right+eps&&(!i||p.y>=route.samples[i-1].y-eps)));
 for(let j=0;j<=850;j++){
   const y=route.start.y+(route.end.y-route.start.y)*j/850;
   const a=positionAt(route,y,1),b=positionAt(route,y,-1);
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<eps);
   assert.ok(Math.abs(Math.cos(a.heading-b.heading)+1)<eps);
   const active=rows.find(r=>a.y>r.top+60&&a.y<r.bottom-60);
   if(active&&active.id!=='offices')assert.ok(Math.abs(a.x-(active.side==='left'?left:right))<1,'keeps to the outer gutter within each panel');
 }
}
for(const l of ['ka','en','ru']){
 const html=readFileSync(new URL('../dist/'+l+'/index.html',import.meta.url),'utf8');
 assert.match(html,/class="gg-terminal"/);
 assert.match(html,/terminal-reel\.js/);
 assert.equal((html.match(/class="gg-inner-journey"/g)||[]).length,1);
 assert.deepEqual([...html.matchAll(/data-section="([^"]+)" data-lane=/g)].map(m=>m[1]),lids);
 assert.match(html,/id="quote-form"/);
 assert.equal((html.match(/data-atlas-photo/g)||[]).length,8);
}
console.log('6 widths, forward/reverse path equality, all 3 locales, hero/quote/map preserved');

for(const height of [620,740,936]){
 const site=10800, maximum=site-height, positions=[maximum-1000,maximum-700,maximum-300,maximum-150,maximum].map(y=>fullPageTail(y,height,site));
 assert.ok(positions.every((x,i)=>i===0||x.desired>positions[i-1].desired));
 assert.ok(Math.abs(positions.at(-1).desired-positions.at(-1).end)<1e-7);
 assert.ok(Math.abs(positions.at(-1).desired-maximum-height*.77)<1e-7);
 const row={id:'contact',top:350,bottom:460,side:'right'};
 const r=buildRoute(routeAround([row],{left:34,right:343},null,positions.at(-1).end),31);
 assert.equal(positionAt(r,positions.at(-1).desired,1).p,1);
 assert.equal(positionAt(r,positions.at(-1).desired,1).x,343);
 assert.ok(positionAt(r,positions.at(-2).desired,-1).y<r.end.y);
}
let angle=Math.PI/2;
for(let k=0;k<15;k++){const next=turnHeading(angle,-Math.PI/2,16);assert.ok(Math.abs(Math.sin((angle-next)/2))<.13);angle=next;}
assert.equal(angle,-Math.PI/2);
