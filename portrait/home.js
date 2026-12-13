const art=document.querySelector('#art'),ink=art.querySelector('canvas');
let showInk=false,hoverTimer;
function mode(active){
 showInk=active;
 clearTimeout(hoverTimer);
 art.setAttribute('aria-pressed',String(Boolean(ink.dataset.ready)&&active));
}
function prepare(){
 const dark=document.documentElement.dataset.theme==='dark';
 ink.dataset.theme=dark?'dark':'light';
 ink.dataset.palette=dark!==new URLSearchParams(location.search).has('swap')?'color':'wine';
 drawPortrait(ink,120);mode(showInk);
}
new MutationObserver(()=>{if(sourcePhoto.naturalWidth&&depthPhoto.naturalWidth)prepare()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
portraitReady.then(prepare);
art.onpointerenter=e=>{if(e.pointerType==='mouse'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)hoverTimer=setTimeout(()=>mode(true),115)};
art.onpointerleave=e=>{if(e.pointerType==='mouse'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)mode(false)};
art.onclick=()=>mode(!showInk);
