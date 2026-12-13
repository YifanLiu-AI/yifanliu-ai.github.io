// Adapted from Rongsheng Wang, https://github.com/w-r-s/w-r-s.github.io
(() => {
  const water = document.getElementById('whale-water');
  const pen = water.getContext('2d');
  if (!pen) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const tau = Math.PI * 2;
  const clamp = n => Math.min(1, Math.max(0,n));
  const pointer = { x:-999, y:-999 };
  function leave() { pointer.x=pointer.y=-999; }
  window.addEventListener("pointermove", e=>{
    if (still.matches || mobile || e.pointerType!=="mouse" || e.buttons) return leave();
    pointer.x=e.clientX; pointer.y=e.clientY;
  }, {passive:true});
  document.documentElement.addEventListener("pointerleave",leave);
  window.addEventListener("blur",leave);
  window.addEventListener("scroll",leave,{passive:true});
  still.addEventListener("change",()=>{leave();resize();});
  const portrait=document.querySelector('.portrait img');
  let w, h, pods, motes, mobile, photo, clock=0, frame=0, last=0;

  // Sample a side profile into stable glyphs once per size, not once per frame.
  function whale(length, direction, phase) {
    const mask=document.createElement('canvas');
    mask.width=400; mask.height=210;
    const g=mask.getContext('2d',{willReadFrequently:true});
    function shape(path,gray) {
      g.fillStyle='rgb('+[gray,gray,gray].join(',')+')';
      g.fill(new Path2D(path));
    }
    shape('M294 108 Q292 151 250 175 Q260 149 254 113Z',112);
    shape('M36 56 C89 94 126 74 174 70 Q188 69 191 50 Q206 54 217 66 C279 54 357 49 390 91 Q402 109 373 133 C311 177 209 141 162 121 Q99 101 39 81Z',185);
    shape('M43 88 C21 85 6 64 3 39 Q24 40 45 62 Q55 26 96 19 Q79 59 53 81Z',191);
    shape('M127 109 C215 118 270 158 389 107 Q344 177 211 139Z',65);
    shape('M249 104 C246 135 196 181 151 181 Q176 162 196 124 Q211 103 249 104Z',150);
    shape('M298 111 Q346 117 395 98 Q367 119 298 116Z',236);
    shape('M278 98 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0',255);
    const pixels=g.getImageData(0,0,400,210).data;
    const size=Math.max(mobile ? 4 : 7,Math.min(10,length/30));
    const scale=length/400, glyphs=[];
    for(let y=0;y<210;y+=size*.92/scale) {
      for(let x=0;x<400;x+=size*.63/scale) {
        const i=4*(Math.floor(y)*400+Math.floor(x));
        if(pixels[i+3]<115) continue;
        const tone=pixels[i],seed=Math.random();
        const set=tone>240?'●':tone>210?'##':tone>175?'WM8#%&':tone>100?'rxSxo+':'·:;~';
        glyphs.push({u:x/400,x:(x-200)*scale,y:(y-100)*scale,
          letter:set[Math.floor(seed*set.length)],alpha:tone>230?1.55:.56+seed*.35});
      }
    }
    return {length,direction,phase,glyphs,size};
  }
  function resize() {
    waterInk=getComputedStyle(root).getPropertyValue("--water").trim();
    columnWidth=document.querySelector("main").clientWidth;
    w=water.clientWidth; h=water.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,2);
    water.width=Math.round(w*ratio); water.height=Math.round(h*ratio);
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.textAlign='center'; pen.textBaseline='middle';
    mobile=matchMedia('(max-width: 680px)').matches;
    photo=portrait.getBoundingClientRect();
    photo.y-=water.getBoundingClientRect().top;
    const length=mobile ? Math.min(178,photo.left*.92) : Math.min(320,Math.max(172,(w-columnWidth)*.42));
    pods=[whale(length,1,0),whale(length*.86,-1,2.7)];
    motes=Array.from({length:Math.min(125,Math.floor(w*h/11500))},()=>({
      x:Math.random()*w,y:Math.random()*h,v:3+Math.random()*9,letter:Math.random()<.8?'·':'°'
    }));
    draw();
  }
  function shade(x) {
    const edge=Math.min(x,w-x);
    if(mobile) return .56;
    const gutter=Math.max(50,(w-columnWidth)/2);
    return .04+.56*clamp((gutter+26-edge)/76);
  }
  function swim(p) {
    const {length:L,direction:d,phase:k,glyphs,size}=p;
    // Narrow screens use the space on either side of the portrait.
    const angle=clock*(d>0 ? .12 : .14)+k;
    const margin=Math.max(122,(w-columnWidth)/2);
    const along=mobile ? photo.left*(.5+.03*Math.sin(angle)) : margin*(.5+.065*Math.sin(angle));
    const cx=d>0?along:w-along;
    const cy=mobile ? photo.y+photo.height*((d>0 ? .69 : .31)+.075*Math.sin(angle))
                    : h*((d>0 ? .66 : .31)+.084*Math.sin(angle));
    const dx=pointer.x-cx, dy=pointer.y-cy;
    const near=still.matches ? 0 : clamp(1-Math.hypot(dx,dy)/(L*.83+54));
    p.lift=(p.lift||0)*.86+near*.14;
    p.kick=((p.kick||0)+p.lift*.085)%tau;
    p.turn=(p.turn||0)*.88+.12*near*Math.tanh(dy/70);
    const elapsed=clock-(p.breath ?? -2);
    const lift=elapsed<1 ? Math.sin(Math.PI*elapsed)**2 : 0;
    const tilt=-.31+.17*Math.cos(angle)+p.turn*.42-.13*lift;
    p.cx=cx; p.cy=cy; p.tilt=tilt;
    const cos=Math.cos(tilt),sin=Math.sin(tilt);
    pen.font='600 '+size+'px ui-monospace, Menlo, monospace';
    for(const q of glyphs) {
      const flex=(1-q.u)**2;
      const beat=clock*2.38+q.u*5.1+k+p.kick;
      const y=q.y+L*(.078+.045*p.lift)*flex*Math.sin(beat);
      const x=q.x+L*.027*flex*Math.cos(beat);
      const px=cx+d*(x*cos-y*sin), py=cy+x*sin+y*cos;
      pen.globalAlpha=Math.min(1,shade(px)*q.alpha*(1+p.lift*.65));
      pen.fillText(q.letter,px,py);
    }
    for(let i=0;i<7;i++) {
      const age=(clock*.24+i*.143+k)%1;
      const x=cx+d*L*(.23*cos+.13*sin-age*.1)+5*Math.sin(age*11+i);
      pen.globalAlpha=shade(x)*Math.sin(age*Math.PI)*.83;
      pen.fillText(i%3?'°':'o',x,cy+L*(.23*sin-.13*cos-.38*age));
    }
    // A short, two-sided spout follows the moving blowhole.
    if(elapsed<1) {
      const ox=cx+d*L*(.18*cos+.075*sin), oy=cy+L*(.18*sin-.075*cos);
      const size=Math.min(58,L*.29);
      for(let i=0;i<12;i++) {
        const t=(elapsed-(i%6)*.052)/.72;
        if(t<=0 || t>=1) continue;
        const x=ox+(i<6?-1:1)*size*t*t*(.4+.06*(i%6));
        const y=oy-size*t*(3.25-2.75*t)*(1-.06*(i%6));
        pen.globalAlpha=.92*Math.sin(Math.PI*t);
        pen.fillText(i%3?'·':'°',x,y);
      }
    }
  }
  let waterInk, columnWidth;
  function draw() {
    pen.clearRect(0,0,w,h);
    pen.fillStyle=waterInk;
    pen.font='12px monospace';
    for(const m of motes) {
      pen.globalAlpha=shade(m.x)*.55;
      pen.fillText(m.letter,m.x+6*Math.sin(clock*.4+m.v),(m.y-clock*m.v%h+h)%h);
    }
    pods.forEach(swim);
    pen.globalAlpha=1;
  }
  function animate(now) {
    if(now-last>=1000/25) {
      if(last) clock+=Math.min(.1,(now-last)/1000);
      last=now;
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function play() {
    waterInk=getComputedStyle(root).getPropertyValue("--water").trim();
    cancelAnimationFrame(frame);
    last=0;
    if(document.hidden || document.querySelector('dialog[open]')) return;
    draw();
    if(!still.matches) frame=requestAnimationFrame(animate);
  }
  window.addEventListener('click', e=>{
    if(still.matches || e.detail!==1 || e.button!==0 || !window.getSelection()?.isCollapsed) return;
    if(!e.target.matches("html,body,main,main > section,.profile,.portrait")) return;
    const y=e.clientY-water.getBoundingClientRect().top;
    for(const p of pods) {
      const dx=(e.clientX-p.cx)*p.direction, dy=y-p.cy;
      const x=dx*Math.cos(p.tilt)+dy*Math.sin(p.tilt);
      const v=dy*Math.cos(p.tilt)-dx*Math.sin(p.tilt);
      if(Math.hypot(x/(p.length*.46),v/(p.length*.16))<1 && clock-(p.breath ?? -2)>1) {
        p.breath=clock;
        break;
      }
    }
  },{passive:true});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',play);
  still.addEventListener('change',play);
  const watch=new MutationObserver(play);
  watch.observe(root,{attributes:true,attributeFilter:['data-theme']});
  document.querySelectorAll('dialog').forEach(el=>watch.observe(el,{attributes:true,attributeFilter:['open']}));
  resize();
  play();
})();
