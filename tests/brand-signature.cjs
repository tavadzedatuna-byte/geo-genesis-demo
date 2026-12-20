'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('dist/assets/brand-signature.css','utf8');
for(const [name,val] of Object.entries({'blue':'#133c61','ink':'#21415e','soft':'#536e86','line':'#e0eaf2','sky':'#f0f6fb'}))
 assert.ok(css.includes('--gg-work-'+name+':'+val));
function channel(x){x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}
function luminosity(s){const a=s.match(/\w\w/g).map(n=>channel(parseInt(n,16)));return .2126*a[0]+.7152*a[1]+.0722*a[2];}
const ratio=(a,b)=>(Math.max(luminosity(a),luminosity(b))+.05)/(Math.min(luminosity(a),luminosity(b))+.05);
for(const [a,b] of [['133c61','ffffff'],['21415e','f0f6fb'],['425e77','f0f6fb'],['536e86','ffffff'],['e9f2fb','133650']])assert.ok(ratio(a,b)>=4.5,[a,b,ratio(a,b)].join(' '));
for(const l of ['ka','en','ru'])for(const p of ['index','about','contact','privacy','terms']){
 const x=fs.readFileSync('dist/'+l+'/'+p+'.html','utf8');assert.equal((x.match(/brand-signature\.css/g)||[]).length,1);assert.equal((x.match(/geo-genesis-icon\.png/g)||[]).length,1);
}
assert.ok(fs.existsSync('dist/assets/geo-genesis-icon.png'));
console.log('Brand palette mapped to the approved workspace, core text ratios pass, logo-derived favicon on every locale and page.');
