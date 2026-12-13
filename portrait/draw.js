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
 // Stable subject plane. Use the source silhouette and close small depth holes.
 const bands=Uint8Array.from(z,(v,i)=>{
  const x=(i%n+.5)/n,y=(Math.floor(i/n)+.5)/m;
  if(x>.412&&x<.507&&y>.148&&y<.177)return 2;
  return v>=.625?2:v>=.235?1:0;
 });
 const plane=Uint8Array.from(bands,(v,i)=>{
  const x=i%n,y=Math.floor(i/n);
  let near=0,far=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const b=bands[at(x+dx,y+dy)];
    if(b===2)near++;
    if(b===0)far++;
  }
  return near>=6?2:far>=7?0:v;
 });
 const tw=Math.ceil(2000/n),th=Math.ceil(2000/m),atlas=surface(tw*n,th*m);
 atlas.textAlign='center';atlas.textBaseline='middle';
 const word='yifanmanipulation';
 for(let i=0;i<n*m;i++){
   const x=i%n,y=Math.floor(i/n),v=tones[i],a=x*tw,b=y*th;
   const around=r=>(tones[at(x-r,y)]+tones[at(x+r,y)]+tones[at(x,y-r)]+tones[at(x,y+r)])/4;
   const l=clamp((v-.05)*1.1+.42*(v-around(1))+.18*(v-around(3)));
   const d=dark?Math.pow(l,.74):1-l,focus=[0,.44,1][plane[i]];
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
 }
 // Cache the three planes. Extend the back surfaces into occluded cells and
 // beyond the picture border so the crop stays constant at every angle.
 const W=canvas.width,pad=Math.ceil(.038*W)+2,dx=W/n,dy=W/m;
 const layers=[0,1,2].map(level=>{
   const ctx=surface(W+2*pad,W+2*pad);
   const radius=Math.ceil(.038*n)+1;
   const donors=Int32Array.from(plane,(p,i)=>p===level?i:-1);
   const queue=[];
   donors.forEach(i=>{if(i>=0)queue.push(i)});
   for(let k=0;k<queue.length;k++){
     const i=queue[k],a=donors[i];
     for(const j of [i-1,i+1,i-n,i+n]){
       if(donors[j]!==-1||plane[j]<level||Math.abs(i%n-j%n)>1)continue;
       if(Math.abs(a%n-j%n)>radius||Math.abs(Math.floor(a/n)-Math.floor(j/n))>radius)continue;
       donors[j]=a;queue.push(j);
     }
   }
   for(let y=-radius;y<m+radius;y++)for(let x=-radius;x<n+radius;x++){
     const j=donors[at(x<0?-1-x:x>=n?2*n-1-x:x,y<0?-1-y:y>=m?2*m-1-y:y)];if(j<0)continue;
     const left=Math.round(x*dx),top=Math.round(y*dy);
     ctx.drawImage(atlas.canvas,j%n*tw,Math.floor(j/n)*th,tw,th,
       pad+left,pad+top,Math.round((x+1)*dx)-left,Math.round((y+1)*dy)-top);
   }
   return ctx.canvas;
 });
 canvas.scene={layers,pad,paper};
 canvas.dataset.ready='true';
 if(!canvas.paint)setupDepth(canvas);
 canvas.paint();
}
function setupDepth(canvas){
 const ctx=canvas.getContext('2d'),W=canvas.width,host=canvas.closest('#art')||canvas.parentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let x=0,y=0,tx=0,ty=0,frame=0,last=0;
 canvas.paint=()=>{
  const {layers,pad,paper}=canvas.scene;
  const strength=reduced.matches?0:Number(canvas.dataset.strength??1);
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,W);
  // A viewpoint moving right reveals more background at the left edge
  // of a fixed subject. Translation only: no zoom or keystone distortion.
  layers.forEach((layer,k)=>{
    const travel=W*strength*[.033,.0135,0][k];
    ctx.drawImage(layer,-pad+x*travel,-pad+y*travel*.65);
  });
 };
 function tick(now=performance.now()){
  const ease=1-Math.exp(-(last?Math.min(45,now-last):16)/80);
  last=now;x+=(tx-x)*ease;y+=(ty-y)*ease;
  if(Math.abs(tx-x)+Math.abs(ty-y)<.005){x=tx;y=ty;frame=0;last=0}else frame=requestAnimationFrame(tick);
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
