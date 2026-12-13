const sourcePhoto=new Image(),depthPhoto=new Image();
sourcePhoto.src='/portrait/street.png';
depthPhoto.src='/portrait/depth.png';
const portraitReady=Promise.all([sourcePhoto.decode(),depthPhoto.decode()]);
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d');
}
function sampleImage(img,w,h){
 const ctx=surface(w,h);ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,0,0,w,h);return ctx.getImageData(0,0,w,h).data;
}
function drawPortrait(canvas,n=120){
 const dark=canvas.dataset.theme==='dark',color=canvas.dataset.palette==='color';
 const paper=dark?'#171716':'#faf9f6',m=Math.round(n*.74);
 const rgb=sampleImage(sourcePhoto,n,m),depth=sampleImage(depthPhoto,n*3,m*3);
 const tones=Float32Array.from({length:n*m},(_,i)=>(.25*rgb[4*i]+.65*rgb[4*i+1]+.1*rgb[4*i+2])/255);
 const at=(x,y)=>Math.min(m-1,Math.max(0,y))*n+Math.min(n-1,Math.max(0,x));
 const clamp=v=>Math.min(1,Math.max(0,v));
 // Median sampling keeps the far side of a silhouette from moving with the foreground.
 const z=Float32Array.from(tones,(_,i)=>{
   const origin=(Math.floor(i/n)*9*n+3*(i%n))*4,values=[];
   for(let j=0;j<3;j++)for(let k=0;k<3;k++)values.push(depth[origin+4*(j*3*n+k)]);
   return values.sort((a,b)=>a-b)[4]/255;
 });
 const tw=Math.ceil(2000/n),th=Math.ceil(2000/m),atlas=surface(tw*n,th*m);
 atlas.textAlign='center';atlas.textBaseline='middle';
 const points=[],word='yifanmanipulation';
 for(let i=0;i<n*m;i++){
   const x=i%n,y=Math.floor(i/n),v=tones[i],a=x*tw,b=y*th;
   const around=r=>(tones[at(x-r,y)]+tones[at(x+r,y)]+tones[at(x,y-r)]+tones[at(x,y+r)])/4;
   const l=clamp((v-.05)*1.1+.42*(v-around(1))+.18*(v-around(3)));
   const d=dark?Math.pow(l,.74):1-l,focus=clamp((z[i]-.28)*2.4);
   const channels=[rgb[4*i],rgb[4*i+1],rgb[4*i+2]];
   const tint=color?channels:dark?[254,154,172]:[65,6,24];
   atlas.fillStyle=paper;atlas.fillRect(a,b,tw,th);
   atlas.fillStyle='rgba('+tint.join(',')+','+((color ? (dark ? .58 : .27) : .42*Math.pow(d,1.5))*(.67+.33*focus))+')';
   atlas.fillRect(a,b,tw,th);
   const ink=color?channels.map(c=>Math.max(0,Math.min(255,255*v+(c-v*255)*1.35+(dark?37:-48)))):
     dark?[170+85*d,46+165*d,84+136*d]:[186-146*d,71-63*d,95-78*d];
   const glyph=word[(x+7*y)%word.length];
   const size=Math.round((.56+1.19*Math.pow(d,.8))*tw);
   atlas.font=(d>.41?'700 ':'400 ')+size+'px Menlo,monospace';
   atlas.fillStyle='rgba('+ink.map(Math.round).join(',')+','+(Math.min(1,.14+1.35*d)*(dark ? .93+.07*focus:.66+.34*focus))+')';
   atlas.fillText(d>.68?glyph.toUpperCase():glyph,a+tw/2,b+th*.52,tw*.99);
   points.push({a,b,x:(x+.5)/n-.5,y:(y+.5)/m-.5,z:z[i]});
 }
 // Backfill only occluded cells. The original near tile always draws last.

 for(let i=0;i<n*m;i++){
   const x=i%n,y=Math.floor(i/n);
   let donor=-1,best=Infinity;
   for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++){
     const j=at(x+dx,y+dy),dist=dx*dx+dy*dy;
     if(dist<best&&z[i]-z[j]>.15){donor=j;best=dist}
   }
   if(donor>=0)points.push({...points[donor],x:points[i].x,y:points[i].y});
 }
 points.sort((a,b)=>a.z-b.z);
 canvas.scene={atlas:atlas.canvas,tw,th,points,n,m,paper};
 canvas.dataset.ready='true';
 if(!canvas.paint)setupDepth(canvas);
 canvas.paint();
}
function setupDepth(canvas){
 const ctx=canvas.getContext('2d'),W=canvas.width,host=canvas.closest('#art')||canvas.parentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let x=0,y=0,tx=0,ty=0,frame=0;
 canvas.paint=()=>{
  const {atlas,tw,th,points,n,m,paper}=canvas.scene;
  const strength=reduced.matches?0:Number(canvas.dataset.strength??1);
  const u=x*strength,v=y*strength;
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,W);
  // Reproject a cloud of individual letter tiles from far to near.
  const scale=W*(1+.038*Math.max(Math.abs(u),Math.abs(v))),stepX=scale/n,stepY=scale/m;
  const travel=Math.min(.021,2.5/n);
  for(const p of points){
   const offset=(p.z-.52)*travel;
   const perspective=1/(1+.018*(u*p.x+v*p.y));
   const cx=W*.5+scale*(p.x+u*offset)*perspective;
   const cy=W*.5+scale*(p.y+v*offset*.74)*perspective;
   const dw=stepX*perspective+1.5,dh=stepY*perspective+1.5;
   ctx.drawImage(atlas,p.a,p.b,tw,th,cx-dw*.5,cy-dh*.5,dw,dh);
  }
 };
 function tick(){
  x+=(tx-x)*.2;y+=(ty-y)*.2;
  if(Math.abs(tx-x)+Math.abs(ty-y)<.005){x=tx;y=ty;frame=0}else frame=requestAnimationFrame(tick);
  canvas.paint();
 }
 function move(a,b){tx=a;ty=b;if(!frame)frame=requestAnimationFrame(tick)}
 canvas.look=move;
 host.addEventListener('pointermove',e=>{
   if(host.id==="art"&&host.getAttribute("aria-pressed")!=="true")return;
   if(canvas.hidden||reduced.matches||!Number(canvas.dataset.strength??1))return;
   const r=host.getBoundingClientRect(),axis=t=>Math.min(1,Math.max(-1,t*2-1));
   move(axis((e.clientX-r.left)/r.width),axis((e.clientY-r.top)/r.height));
 });
 for(const type of ['pointerleave','pointercancel','pointerup'])host.addEventListener(type,e=>{if(type!=='pointerup'||e.pointerType==='touch')move(0,0)});
 reduced.addEventListener('change',()=>move(0,0));
}
