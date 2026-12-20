const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const hyp=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
export const neutral=(a,b,c)=>a+(b-a)*c;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const toward=(a,b,s)=>({x:lerp(a.x,b.x,s/hyp(a,b)),y:lerp(a.y,b.y,s/hyp(a,b))});
function quadratic(a,c,b,t){return {x:(1-t)**2*a.x+2*(1-t)*t*c.x+t*t*b.x,y:(1-t)**2*a.y+2*(1-t)*t*c.y+t*t*b.y};}
export function buildRoute(points,radius){
 const raw=points.filter((p,i)=>i===0||hyp(points[i-1],p)>.03);
 if(raw.length<2)return null;
 const crossings=[];
 for(let i=1;i<raw.length;i++){
   const a=raw[i-1],b=raw[i];
   if(Math.abs(b.y-a.y)<.25&&Math.abs(b.x-a.x)>2)
    crossings.push({y:(a.y+b.y)/2,extra:Math.abs(b.x-a.x)*.53,width:Math.min(121,Math.max(49,Math.abs(b.x-a.x)*.25))});
 }
 const out=[raw[0]];
 for(let i=1;i<raw.length-1;i++){
   const a=raw[i-1], p=raw[i], b=raw[i+1];
   const r=Math.min(radius,hyp(a,p)*.29,hyp(p,b)*.29);
   const p1=toward(p,a,r),p2=toward(p,b,r);
   for(let j=0;j<=14;j++)out.push(quadratic(p1,p,p2,j/14));
 }
 out.push(raw.at(-1));
 let dist=0, drag=0;
 const s=out.map((p,i)=>{
  if(i){dist+=hyp(out[i-1],p);drag+=Math.abs(p.x-out[i-1].x)*.53;}
  return {...p,dist,virtual:p.y+drag};
 });
 return {samples:s,crossings, start:s[0], end:s.at(-1), span:s.at(-1).virtual-s[0].virtual};
}
function sample(a,t,k){
 let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m][k]<t)l=m;else r=m;}
 const [u,v]=[a[l],a[r]];
 if(t<=a[0][k])return a[0];
 if(t>=a.at(-1)[k])return a.at(-1);
 const n=clamp((t-u[k])/Math.max(.001,v[k]-u[k]),0,1);
 return {x:lerp(u.x,v.x,n),y:lerp(u.y,v.y,n),dist:lerp(u.dist,v.dist,n),virtual:lerp(u.virtual,v.virtual,n)};
}
export function positionAt(route,documentY,direction=1){
 const {start,end,samples}=route;
 const p=clamp((documentY-start.y)/(end.y-start.y),0,1);
 const y=lerp(start.y,end.y,p);
 const horizontal=route.crossings.reduce((total,c)=>total+c.extra*smooth((y-c.y+c.width)/(2*c.width)),0);
 // Each crossover borrows scroll distance only from its own empty divider.
 // Long straight stretches and the end of the page stay in the viewport.
 const node=sample(samples,y+horizontal,'virtual');
 const a=sample(samples,node.dist-5,'dist'),b=sample(samples,node.dist+5,'dist');
 const heading=Math.atan2((b.y-a.y)*direction,(b.x-a.x)*direction);
 return {...node,heading,p};
}
export function routeAround(rows,limits,map,tailY){
 const {left,right}=limits, x=r=>r.side==='left'?left:right;
 const out=[{x:x(rows[0]),y:rows[0].top+54}];
 for(let i=0;i<rows.length;i++){
   const row=rows[i], next=rows[i+1];
   if(next){
     const mid=(row.bottom+next.top)/2;
     if(map&&next.id==='offices'){
       out.push({x:x(row),y:mid},{x:x(next),y:mid},{x:x(next),y:map.entryY});
     }else out.push({x:x(row),y:mid},{x:x(next),y:mid});
   }
 }
 const last=rows.at(-1);
 out.push({x:x(last),y:Math.max(last.bottom-35,tailY??0)});
 return out;
}

export function fullPageTail(scrollY, height, documentHeight){
 const limit=Math.max(0,documentHeight-height);
 const y=clamp(scrollY,0,limit);
 const nearEnd=smooth((y-(limit-height*.95))/(height*.95));
 return {desired:y+height*(.57+.20*nearEnd),end:limit+height*.77};
}
export function turnHeading(from,to,dt){
 let delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 if(Math.abs(Math.abs(delta)-Math.PI)<.0001)delta=Math.PI;
 const step=dt*.0145;
 return Math.abs(delta)<=step?to:from+Math.sign(delta)*step;
}

export function traceSlice(route,head,direction,length=104){
 const start=Math.max(0,head-(direction>0?length:0));
 const end=Math.min(route.end.dist,head+(direction<0?length:0));
 const n=Math.max(1,Math.ceil((end-start)/11));
 return Array.from({length:n+1},(_,i)=>sample(route.samples,lerp(start,end,i/n),'dist'));
}
export function vehicleMix(rows,indices,y){
 let old=indices[0];
 for(let i=1;i<rows.length;i++){
   const next=indices[i], low=rows[i-1].bottom,high=rows[i].top;
   if(old===next)continue;
   const middle=(low+high)/2,span=Math.max(25,(high-low)*.46);
   if(y<middle-span)return [{index:old,weight:1}];
   if(y<middle+span){
    const t=smooth((y-middle+span)/(2*span));
    return [{index:old,weight:1-t},{index:next,weight:t}];
   }
   old=next;
 }
 return [{index:old,weight:1}];
}
