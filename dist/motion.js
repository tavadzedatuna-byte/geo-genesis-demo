const reduction=matchMedia('(prefers-reduced-motion: reduce)');
const hero=document.querySelector('.hero'), passage=document.querySelector('.passage');
let frame=0;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function render(){
 frame=0;
 if(reduction.matches){hero.removeAttribute('style');passage.removeAttribute('style');return;}
 const h=hero.getBoundingClientRect(), s=passage.getBoundingClientRect(), vh=innerHeight;
 const p=clamp(-h.top/Math.max(h.height,1),0,1);
 const q=clamp((vh-s.top)/Math.max(vh+s.height,1),0,1);
 hero.style.setProperty('--hero-shift',`${p*12}%`);
 hero.style.setProperty('--intro-shift',`${p*-35}px`);
 passage.style.setProperty('--sea-shift',`${(q-.5)*17}%`);
 passage.style.setProperty('--sea-scale',String(1.13+q*.08));
}
function queue(){if(!frame)frame=requestAnimationFrame(render);}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
reduction.addEventListener?.('change',queue);queue();
