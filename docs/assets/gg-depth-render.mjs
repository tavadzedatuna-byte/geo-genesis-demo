// Software path for browsers with unavailable WebGL. Use the same scene graph,
// positions, camera and depth test. There are no profile images or video cuts.
export function depthRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 let W,H,frame,rgba,Z,tex,ratio=1;
 const pack=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
 const channel=v=>v<.0031308?v*3294.6:269.025*v**(1/2.4)-14.025;
 const prepared=new WeakMap();
 let seaView,seaX,seaZ,sunX,vessel,bearingX,bearingZ,focus;
 const swell=new Float32Array(65536);
 let seed=87;
 for(let j=0;j<swell.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;swell[j]=seed/4294967296-.5}
 function wind(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=(i+j*256)&65535;
  return (1-b)*((1-a)*swell[k]+a*swell[(k+1)&65535])+b*((1-a)*swell[(k+256)&65535]+a*swell[(k+257)&65535]);
 }
 let wake=null,water=false,depth=1,logo=false;
 function tri(ax,ay,az,bx,by,bz,cx,cy,cz,rgb){
  const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxY=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
  if(minY>maxY)return;
  const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
  if(minX>maxX)return;
  const x1=bx-ax,x2=cx-ax,y1=by-ay,y2=cy-ay,area=x1*y2-y1*x2;
  if(Math.abs(area)<1e-6)return;
  const du=y2/area,dv=-y1/area,deltaB=bz-az,deltaC=cz-az;
  for(let y=minY;y<=maxY;y++){
   let u=((minX-ax)*y2-(y-ay)*x2)/area,v=(x1*(y-ay)-y1*(minX-ax))/area,k=y*W+minX;
   for(let x=minX;x<=maxX;x++,k++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const z=az+deltaB*u+deltaC*v;
    if(z<=Z[k])continue;
    if(!logo)Z[k]=z;
    if(logo&&tex){
     const q=(u*bz)/z,l=(v*cz)/z;
     const U=depth===0?l:q+l,V=depth===0?q:1-l;
     const ink=tex[Math.max(0,Math.min(107,V*108|0))*388+Math.max(0,Math.min(387,U*388|0))];
     const a=(ink>>>24)/255,under=rgba[k],light=.91+.075*Math.cos((U-.5)*88.3);
     rgba[k]=pack((under&255)*(1-a)+(ink&255)*a*light,((under>>8)&255)*(1-a)+((ink>>8)&255)*a*light,((under>>16)&255)*(1-a)+((ink>>16)&255)*a*light);
    }else if(water){
     const tx=(x-W*.5)/focus,ty=(H*.5-y)/focus;
     const dx=(tx*seaView[0]+ty*seaView[4]-seaView[8])/z,dz=(tx*seaView[2]+ty*seaView[6]-seaView[10])/z;
     const px=seaX+dx,pz=seaZ+dz;
     const chop=wind(px*.7,pz*1.12),detail=wind(px*2.4+pz,pz*4.8);
     let wave=chop*26+detail*16+wind(px*.18,pz*.29)*19+Math.max(0,detail+.45*chop-.31)*82;
     if(vessel){
      const fx=px-vessel.sx,fz=pz-vessel.sz;
      if(Math.abs(fx)<36&&Math.abs(fz)<36){
       const along=fx*bearingX+fz*bearingZ,across=fz*bearingX-fx*bearingZ;
       const half=6.3-Math.max(0,Math.abs(along)-12)*.37;
       const reflected=across+(dz*bearingX-dx*bearingZ)*sunX+chop*.87;
       if(Math.abs(reflected)<half&&Math.abs(along)<21)wave-=32;
       if(Math.abs(Math.abs(across)-half+detail*.5)<.25&&Math.abs(along)<19.6)wave+=44+chop*40;
      }
     }
     if(wake){
      const dx=x-wake.x,dy=y-wake.y,run=(dx*wake.u+dy*wake.v)/wake.w;
      if(run>0&&run<5){
       const lateral=Math.abs(dx*wake.v-dy*wake.u)/wake.w;
       const edge=Math.abs(lateral-.61-run*.32-.042*Math.sin(y*.35+x*.38));
       if(edge<.17||lateral<.62)wave+=wake.a*(1-run*.2)*(edge<.17?51:16)*(1+Math.sin(313*x+913*y)*.63);
      }
     }
     const haze=Math.min(1,1/(z*215));wave*=1-haze*.95;
     rgba[k]=pack(Math.max(0,52+wave+151*haze),105+wave+115*haze,134+wave+98*haze);
    }else rgba[k]=rgb;
   }
  }
 }
 function draw(scene,camera){
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  const view=camera.matrixWorldInverse;
  const F=H*.5*camera.projectionMatrix.elements[5],X=W*.5,Y=H*.5;
  for(let y=0;y<H;y++){
   const t=Math.min(1,y/H*2.7)*(1-.52*(this.climb||0));
   const sky=1-(this.clearSky||0);rgba.fill(pack(255-(108-78*t)*sky,255-(73-54*t)*sky,255-(45-32*t)*sky),y*W,(y+1)*W);
  }
  Z.fill(0);
  const mat=view.clone();
  seaView=camera.matrixWorld.elements;seaX=camera.position.x;seaZ=camera.position.z;focus=F;
  vessel=this.pose;sunX=1.42/Math.max(2,camera.position.y+.4);
  bearingX=Math.cos((vessel?.shipYaw||0)+(scene.userData.heading||0));bearingZ=-Math.sin((vessel?.shipYaw||0)+(scene.userData.heading||0));
  wake=null;
  if(this.pose?.p>.338&&this.pose.p<.465){
   const q=this.pose,angle=q.shipYaw+(scene.userData.heading||0);
   const at=d=>{
    const point=camera.position.clone().set(q.sx-Math.cos(angle)*d,-.4,q.sz+Math.sin(angle)*d).project(camera);
    return [X+X*point.x,Y-Y*point.y];
   };
   const [x,y]=at(20),[tx,ty]=at(30),len=Math.hypot(tx-x,ty-y)||1;
   wake={x,y,u:(tx-x)/len,v:(ty-y)/len,w:Math.max(len,W*.035),a:Math.min(1,(q.p-.338)*70,(.465-q.p)*70)};
  }
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.renderOrder===-1)return;
   const g=o.geometry,m=o.material;
   if(!m.visible||m.opacity===0)return;
   water=!!m.uniforms?.uShip;logo=!!m.map?.image;
   if(logo&&!tex){
    const plate=document.createElement('canvas');plate.width=388;plate.height=108;
    const gc=plate.getContext('2d');
    gc.drawImage(m.map.image,0,0,388,108);tex=new Uint32Array(gc.getImageData(0,0,388,108).data.buffer);
   }
   mat.multiplyMatrices(view,o.matrixWorld);
   const M=mat.elements,R=o.matrixWorld.elements;
   if(!g.boundingSphere)g.computeBoundingSphere();
   const {center,radius}=g.boundingSphere;
   const z0=-(M[2]*center.x+M[6]*center.y+M[10]*center.z+M[14]),rad=radius*mat.getMaxScaleOnAxis();
   if(z0+rad<.16||z0-rad>300||Math.abs(M[0]*center.x+M[4]*center.y+M[8]*center.z+M[12])>rad+(z0+rad)*X/F)return;
   const p=g.attributes.position.array,index=g.index?.array,norm=g.attributes.normal?.array;
   let v=prepared.get(g);
   if(!v){v=new Float32Array(p.length);prepared.set(g,v)}
   let left=W,right=0,top=H,bot=0,near=false;
   for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const d=-(M[2]*x+M[6]*y+M[10]*z+M[14]);
    const inv=1/Math.max(.16,d);
    const a=X+F*(M[0]*x+M[4]*y+M[8]*z+M[12])*inv;
    const b=Y-F*(M[1]*x+M[5]*y+M[9]*z+M[13])*inv;
    v[i]=a;v[i+1]=b;v[i+2]=d;
    if(d<.16)near=true;
    if(a<left)left=a;if(a>right)right=a;if(b<top)top=b;if(b>bot)bot=b;
   }
   if(left>=W||right<0||top>=H||bot<0)return;
   const col=m.color??{r:.5,g:.5,b:.5},r=channel(col.r),gr=channel(col.g),b=channel(col.b);
   const N=index?index.length:p.length/3;
   for(let j=0;j<N;j+=3){
    const a=(index?index[j]:j)*3,h=(index?index[j+1]:j+1)*3,k=(index?index[j+2]:j+2)*3;
    const ax=v[a],ay=v[a+1],az=v[a+2],bx=v[h],by=v[h+1],bz=v[h+2],cx=v[k],cy=v[k+1],cz=v[k+2];
    if((ax<0&&bx<0&&cx<0)||(ax>W&&bx>W&&cx>W)||(ay<0&&by<0&&cy<0)||(ay>H&&by>H&&cy>H)||(az<.16&&bz<.16&&cz<.16))continue;
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(!near&&((m.side===0&&det>0)||(m.side===1&&det<0)))continue;
    const nx=norm?.[a]||0,ny=norm?.[a+1]||0,nz=norm?.[a+2]||0;
    const u=R[0]*nx+R[4]*ny+R[8]*nz,t=R[1]*nx+R[5]*ny+R[9]*nz,w=R[2]*nx+R[6]*ny+R[10]*nz;
    const diffuse=Math.max(0,-.565*u+.67*t+.4*w);
    const rim=Math.max(0,.41*u+.62*t-.69*w);
    const enamel=m.userData?.enamel;
    const brightness=enamel?.745+.098*t+.235*diffuse+.13*rim**6+.062*Math.max(0,-t):.675+.138*t+.335*diffuse+.17*rim**5;
    const fog=Math.min(.88,Math.max(0,((az+bz+cz)/3-51)*.0024*(1-.76*(this.climb||0))));
    const s=brightness*(1-fog),rgb=pack(r*s+fog*208,gr*s+fog*223,b*s+fog*233);
    depth=j;
    if(near&&Math.min(az,bz,cz)<.16){
     const pts=[];
     for(const [a1,b1] of [[a,h],[h,k],[k,a]]){
      const za=v[a1+2],zb=v[b1+2];
      if(za>=.16)pts.push([v[a1],v[a1+1],1/za]);
      if((za>=.16)!==(zb>=.16)){
       const q=(.16-za)/(zb-za);
       const cut=(i,offset)=>offset+((v[a1+i]-offset)*Math.max(.16,za)*(1-q)+(v[b1+i]-offset)*Math.max(.16,zb)*q)/.16;
       pts.push([cut(0,X),cut(1,Y),6.25]);
      }
     }
     for(let i=2;i<pts.length;i++)tri(...pts[0],...pts[i-1],...pts[i],rgb);
    }else tri(ax,ay,1/az,bx,by,1/bz,cx,cy,1/cz,rgb);
   }
  });
  // Contact shading follows the world coordinates, only on the road or rail surface.
  const q=this.pose;
  if(q&&(q.p<.24||q.p>.56&&q.p<.948)){
   const air=q.p>=.8,rail=q.p>.56&&!air;
   const cx=air?this.flight[0]:rail?q.rx:q.tx,cz=air?this.flight[2]:rail?-310:3.75;
   const L=camera.matrixWorld.elements,origin=camera.position;
   const altitude=air?Math.max(0,this.flight[1]):0;
   const yaw=scene.userData.heading||0,sin=Math.sin(yaw),cos=Math.cos(yaw);
   for(let y=0;y<H;y++){
    const ty=(Y-y)/F;
    for(let x=0;x<W;x++){
     const tx=(x-X)/F,dy=L[1]*tx+L[5]*ty-L[9];
     if(dy>=-.0001)continue;
     const t=-origin.y/dy,k=y*W+x;
     if(Math.abs(1-t*Z[k])>.028)continue;
     const dx=origin.x-cx+(L[0]*tx+L[4]*ty-L[8])*t,dz=origin.z-cz+(L[2]*tx+L[6]*ty-L[10])*t;
     const along=dx*cos-dz*sin,across=dx*sin+dz*cos;
     if(air){
      // An oblique cast shadow, with a tighter, darker contact below each tyre.
      const sx=dx-(3.25+altitude)*.84,sz=dz+(3.25+altitude)*.59;
      const u=sx*cos-sz*sin,v=Math.abs(sx*sin+sz*cos);
      const d=Math.min(Math.sqrt(.009*u*u+v*v)-1.76,Math.max(v-14.95,Math.abs(u+v*.34+1.6)-3.71+v*.175),
       Math.max(v-6.25,Math.abs(u+14+v*.38)-2.1));
      const penumbra=.78+.37*altitude;
      const shade=Math.min(1,Math.max(0,.5-d/penumbra));
      const contact=Math.min((along+2.55)**2*.55+(Math.abs(across)-1.48)**2,(along-13.38)**2+across**2);
      const dark=(.275*shade*shade*(3-2*shade)+.35*Math.max(0,1-contact*1.6))/(1+.48*altitude);
      let grain=0;
      if(Math.abs(dz+0.5)<17.6&&Math.abs(dx+cx-825.5)<112.5){
       const wx=dx+cx,wz=dz+cz;
       grain=.053*wind(wx*.36,wz*.43)+.04*wind(wx*3.4,wz*3.4)+.06*wind(Math.floor(wx/9),Math.floor(wz/6));
      }
      const light=1+grain-dark,color=rgba[k];
      rgba[k]=pack((color&255)*light,((color>>8)&255)*(light+dark*.064),((color>>16)&255)*(light+dark*.145));
      continue;
     }
     const d=Math.max(Math.abs(across)-1.08,Math.abs(along-(rail?5.5:1.5))-(rail?12.7:8.15));
     if(d<.72){
      const m=1-.38*(1-Math.max(0,d)/.72),color=rgba[k];
      rgba[k]=pack((color&255)*m,((color>>8)&255)*m,((color>>16)&255)*m);
     }
    }
   }
  }
  ctx.putImageData(frame,0,0);
 }
 return {shadowMap:{},setPixelRatio(d){ratio=d},setSize(w,h){
  const s=Math.min(ratio,Math.sqrt(965000/(w*h)));
  W=canvas.width=Math.round(w*s);H=canvas.height=Math.round(h*s);
  frame=ctx.createImageData(W,H);rgba=new Uint32Array(frame.data.buffer);Z=new Float32Array(W*H);
 },render:draw,software:true};
}
