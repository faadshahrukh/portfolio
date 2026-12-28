/* Version E home: version B's binary pixelated portrait (digit field), ported with light/dark themes
   and an intro where the terminal's digits settle into the portrait. Needs SITE (data.js). */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>v*v*(3-2*v);
const still=document.documentElement.classList.contains('still');
/* reduced motion: the same story told with fades; digits don't fly or react to the pointer */
const calm=!still&&document.documentElement.classList.contains('calm');
/* lite tier: older or low-memory devices draw a coarser portrait (fewer digits) */
const lite=()=>document.documentElement.dataset.fx==='lite';
const FEAT=SITE.featured;
let LIGHT=true,INK='#32404f',ACC='#0044ff',INKRGB=[50,64,79],ACCRGB=[0,68,255];
const hex=h=>{h=h.trim().replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
let BG='#f4f4f1';
function readTheme(){const cs=getComputedStyle(document.documentElement);const was=LIGHT;BG=cs.getPropertyValue('--bg').trim()||BG;
  LIGHT=document.documentElement.dataset.theme!=='dark';INK=cs.getPropertyValue('--fg').trim()||INK;ACC=cs.getPropertyValue('--accent-text').trim()||ACC;
  INKRGB=hex(INK);ACCRGB=hex(ACC);if(was!==LIGHT||!CELLS.length){built=0;for(const k in atlas)delete atlas[k]}}
let intro=window.__bootPending&&!calm?0:1;
addEventListener('boot:handoff',()=>{intro=calm?1:0;energy=120;dirty=true});
addEventListener('boot:skip',()=>{intro=1;dirty=true});
addEventListener('themechange',()=>{for(const k in atlas)delete atlas[k];built=0;layout()});
/* statement words */
$$('.say .big').forEach(p=>p.innerHTML=p.textContent.split(' ').map(w=>`<span class="w">${w}</span>`).join(' '));
const words=$$('.say .w'),wf=words.map(()=>0);

/* ---------- digit field: portrait → scatter → projects ---------- */
const cv=$('#field'),x=cv.getContext('2d'),say=$('#say'),feats=$$('.feat'),slot=$('#slot');
/* HD portrait: sampled from the original photo at a grid that suits the screen.
   The sunglass lenses get cells half the size, so the skyline reflected in them stays readable. */
const CROP={x:60,y:20,w:1020,h:1382},CHIN=.65;
const LENSES=[{x:721,y:468,rx:76,ry:81},{x:910,y:497,rx:67,ry:80}];
const photo=new Image();
let CELLS=[],P=[],N=0,built=0;
function build(cols){
  built=cols;
  const rows=Math.round(cols*CROP.h/CROP.w/1.3),FW=cols*2,FH=rows*2;
  /* halve in steps before the final resize, so fine detail doesn't alias */
  let src=photo,sx=CROP.x,sy=CROP.y,sw=CROP.w,sh=CROP.h;
  while(sw/2>FW){const o=document.createElement('canvas');o.width=Math.round(sw/2);o.height=Math.round(sh/2);const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,sx,sy,sw,sh,0,0,o.width,o.height);src=o;sx=sy=0;sw=o.width;sh=o.height}
  const o=document.createElement('canvas');o.width=FW;o.height=FH;const g=o.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,sx,sy,sw,sh,0,0,FW,FH);
  const d=g.getImageData(0,0,FW,FH).data,fine=new Float32Array(FW*FH),base=new Float32Array(cols*rows);
  for(let k=0;k<FW*FH;k++)fine[k]=d[k*4]/255;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*2*FW+i*2;base[j*cols+i]=(fine[k]+fine[k+1]+fine[k+FW]+fine[k+FW+1])/4}
  /* local contrast: push each cell away from the mean of its neighbours */
  const sharpen=(a,w,h,i,j,r,amt)=>{let sum=0,n=0;for(let y=Math.max(0,j-r);y<=Math.min(h-1,j+r);y++)for(let x=Math.max(0,i-r);x<=Math.min(w-1,i+r);x++){sum+=a[y*w+x];n++}
    const mean=sum/n;return{v:clamp(a[j*w+i]+(a[j*w+i]-mean)*amt),mean}};
  /* cut-out of the subject (made once, offline): on paper the black studio background drops away
     without punching holes in dark hair, beard or shirt */
  let MK=null;
  if(LIGHT&&mask.complete&&mask.naturalWidth){const r=mask.naturalWidth/photo.naturalWidth,mc=document.createElement('canvas');mc.width=FW;mc.height=FH;
    const mg=mc.getContext('2d',{willReadFrequently:true});mg.drawImage(mask,CROP.x*r,CROP.y*r,CROP.w*r,CROP.h*r,0,0,FW,FH);MK=mg.getImageData(0,0,FW,FH).data}
  const inSubject=(u,v)=>MK?MK[(Math.min(FH-1,v*FH|0)*FW+Math.min(FW-1,u*FW|0))*4]/255:1;
  CELLS=[];
  const add=(u,v,val,mean,k,lens)=>{
    let al;
    if(LIGHT){
      /* light theme: ink on paper, so the tones flip; the black studio background (dark and flat) stays empty */
      const m=inSubject(u,v);
      if(MK?m<.35:(mean<=.037&&val<.07))al=0;
      else{al=MK?Math.pow(clamp((.95-val)/.85),1.7):Math.pow(clamp((.97-val)/.9),1.05)*.9;if(!lens)al=Math.max(al,.085);if(MK)al*=clamp((m-.35)/.4)}
    }else{
      al=Math.pow(clamp((val-.03)/.74),.82);
      if(mean>.037&&!lens)al=Math.max(al,.085); /* a faint floor keeps hair and shirt readable against the black */
    }
    al*=clamp(Math.min(u,1-u)/.07+(v<.7?1:0));
    if(al>=.035)CELLS.push({u,v,a:al,k,lens})};
  const inLens=(u,v)=>LENSES.some(l=>{const dx=(CROP.x+u*CROP.w-l.x)/l.rx,dy=(CROP.y+v*CROP.h-l.y)/l.ry;return dx*dx+dy*dy<1});
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i+.5)/cols,v=(j+.5)/rows;
    if(inLens(u,v)){for(let m=0;m<4;m++){const fi=i*2+(m&1),fj=j*2+(m>>1),q=sharpen(fine,FW,FH,fi,fj,2,.7);add((fi+.5)/FW,(fj+.5)/FH,q.v,q.mean,.5,true)}continue}
    const q=sharpen(base,cols,rows,i,j,2,.75);add(u,v,q.v,q.mean,1,false)}
  N=CELLS.length;
  P=Array.from({length:N},()=>({ch:Math.random()<.5?'0':'1',r1:Math.random(),r2:Math.random(),lag:Math.random()*.35,ox:0,oy:0,vx:0,vy:0}));
  sparks.length=0;
}
let W=0,H=0,dpr=1,states=[],anchors=[];
const imgs=FEAT.slice(0,feats.length).map(p=>{const im=new Image();im.src=SITE.img+p.img;im.onload=()=>layout();return im});
photo.onload=()=>layout();photo.src=SITE.img+'portrait.jpg';
const mask=new Image();mask.onload=()=>{built=0;layout()};mask.src=SITE.img+'portrait-mask.png';

function portraitState(){
  const r=slot.getBoundingClientRect(),hero=$('#top').getBoundingClientRect(),head=$('.hero h1').getBoundingClientRect(),top=r.top+scrollY;
  /* size the portrait so the chin sits just above the headline; the dark shirt runs behind the text */
  const chin=head.top+scrollY-top-8,h=Math.max(260,Math.min(chin/CHIN,r.width*(r.width<560?1.18:1.1)*CROP.h/CROP.w)),w=h*CROP.w/CROP.h;
  const ox=r.left+(r.width-w)/2,oy=top+Math.max(0,chin-h*CHIN),end=hero.bottom+scrollY;
  const cols=Math.round(lite()?clamp(w/5.2,84,112):clamp(w/3.9,118,164));
  if(cols!==built)build(cols);
  const cw=w/cols,ch=h/Math.round(cols*CROP.h/CROP.w/1.3);
  return{size:cw*1.6,t:CELLS.map(c=>{const y=oy+c.v*h;return{x:ox+c.u*w,y,w:cw*c.k,h:ch*c.k,s:cw*1.6*c.k,lens:c.lens,a:c.a*clamp((end-y)/110),c:INKRGB}})};
}
/* (not used on the home page now: the digits scatter while the words fade in, as in the Signal version)
   the statement, spelled in digits: each word of the second section is rasterised where it sits
   (once its sticky block is pinned), and the portrait's digits are sent to the inked pixels. */
let SCATTER=null;
function textState(PS){
  const stick=say.querySelector('.stick'),sb=stick.getBoundingClientRect();
  if(!words.length||!sb.width)return scatterState();
  const cs=getComputedStyle(words[0]),fs=parseFloat(cs.fontSize)||32;
  const font=`${cs.fontWeight||400} ${fs}px ${cs.fontFamily}`;
  const boxes=words.map(w=>{const r=w.getBoundingClientRect();return{x:r.left,y:r.top-sb.top,w:r.width,h:r.height,t:w.textContent}});
  const L=Math.min(...boxes.map(b=>b.x))-4,T=Math.min(...boxes.map(b=>b.y))-4,R=Math.max(...boxes.map(b=>b.x+b.w))+4,B=Math.max(...boxes.map(b=>b.y+b.h))+4;
  const o=document.createElement('canvas');o.width=Math.ceil(R-L);o.height=Math.ceil(B-T);const g=o.getContext('2d',{willReadFrequently:true});
  g.font=font;g.fillStyle='#000';g.textBaseline='alphabetic';
  const m=g.measureText('Hg'),asc=m.fontBoundingBoxAscent||fs*.97,desc=m.fontBoundingBoxDescent||fs*.24;
  boxes.forEach(b=>g.fillText(b.t,b.x-L+(b.w-g.measureText(b.t).width)/2,b.y-T+(b.h-(asc+desc))/2+asc));
  const d=g.getImageData(0,0,o.width,o.height).data;
  const budget=Math.floor(N/2)*.92;let step=Math.max(2,fs/15),pts;
  for(let k=0;k<8;k++){pts=[];
    for(let y=step/2;y<o.height;y+=step)for(let xx=step/2;xx<o.width;xx+=step){
      if(d[((y|0)*o.width+(xx|0))*4+3]>110){const px=xx+L,py=y+T;let wi=0,best=1e9;
        for(let j=0;j<boxes.length;j++){const b=boxes[j],dx=Math.max(b.x-px,0,px-b.x-b.w),dy=Math.max(b.y-py,0,py-b.y-b.h),dd=dx*dx+dy*dy;if(dd<best){best=dd;wi=j;if(!dd)break}}
        pts.push({x:px,y:py,w:wi})}}
    if(pts.length<=budget)break;step*=1.08}
  /* shuffle so the digits that land first are spread across the sentence */
  for(let k=pts.length-1;k>0;k--){const j=(k*7919+13)%(k+1);[pts[k],pts[j]]=[pts[j],pts[k]]}
  const t=new Array(N);let q=0;
  for(let n=0;n<N;n++){const p=P[n];
    if(!(n&1)&&q<pts.length){const pt=pts[q++];t[n]={x:pt.x,y:pt.y,a:.92,c:INKRGB,wi:pt.w,lag:.72*pt.w/Math.max(1,words.length-1)+((n*37)%100)/100*.06}}
    else{const o=PS&&PS.t[n];t[n]=o?{x:o.x,y:o.y-H*.35,a:0,c:INKRGB,wi:-1}:{x:p.r1*W,y:p.r2*H,a:0,c:INKRGB,wi:-1}}}
  return{size:step*1.62,t};
}
/* the ending: every digit flies to a random spot on the full screen, fading as it goes */
function outroState(){return{size:9,t:P.map(p=>({x:(p.r2*1.1-.05)*W,y:(p.r1*1.1-.05)*H,a:0,c:ACCRGB}))}}
function scatterState(){return{size:8,t:P.map(p=>({x:p.r1*W,y:p.r2*H,a:.07+p.lag*.22,c:ACCRGB}))}}
function imageState(i){
  const sec=feats[i],stick=sec.querySelector('.stick'),shot=sec.querySelector('.shot');
  const a=shot.getBoundingClientRect(),b=stick.getBoundingClientRect();
  const rx=a.left-b.left,ry=a.top-b.top,w=a.width,h=a.height,im=imgs[i];
  if(!im.complete||!im.naturalWidth||!w)return scatterState();
  const M=Math.ceil(N/2),cols=Math.max(1,Math.round(Math.sqrt(M*w/h))),rows=Math.ceil(M/cols);
  const o=document.createElement('canvas');o.width=cols;o.height=rows;const g=o.getContext('2d',{willReadFrequently:true});
  const k=Math.max(w/h/(im.naturalWidth/im.naturalHeight),1),sw=im.naturalWidth/Math.max((im.naturalWidth/im.naturalHeight)/(w/h),1),sh=im.naturalHeight/k;
  g.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,0,0,cols,rows);
  const d=g.getImageData(0,0,cols,rows).data;
  /* shuffle which digit lands where, so the flight reads as a swarm */
  const t=new Array(N);
  for(let n=0;n<N;n++){const m=((n>>1)*7919)%M,cx=m%cols,cy=Math.floor(m/cols),q=(cy*cols+cx)*4;
    t[n]={x:rx+(cx+.5)*w/cols,y:ry+(cy+.5)*h/rows,a:1,c:LIGHT?[Math.min(d[q],210),Math.min(d[q+1],214),Math.min(d[q+2],220)]:[Math.max(d[q],26),Math.max(d[q+1],30),Math.max(d[q+2],38)]}}
  return{size:Math.max(w/cols,h/rows)*1.5,t};
}
const atlas={};
function sprite(ch,col,size){const key=ch+col+size.toFixed(2)+'@'+dpr;let s=atlas[key];if(s)return s;
  const box=Math.ceil(size*1.6*dpr),o=document.createElement('canvas');o.width=o.height=box;const g=o.getContext('2d');
  g.font=`700 ${size*dpr}px "Geist Mono",monospace`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(ch,box/2,box/2);
  return atlas[key]={img:o,w:box/dpr}}
/* the resting portrait is painted once to its own layer; each frame only touches the digits that moved */
let layer=null;const sparks=[],moved=[];
/* each cell is a digit over a soft block of tone; under the pointer the block fades and the digit grows */
function stamp(g,n,x0,y0,hot=0){const q=states[0].t[n],al=q.a;if(al<.03)return;
  const grow=q.lens?1:1+hot*.55,s=sprite(P[n].ch,hot>.78?ACC:INK,q.s);
  g.fillStyle=INK;g.globalAlpha=Math.pow(al,1.7)*(q.lens?.8:.34)*(1-hot*.85);g.fillRect(x0-q.w/2,y0-q.h/2,q.w,q.h);
  g.globalAlpha=q.lens?al*.6:Math.min(1,Math.pow(al,.8)*(1+hot*.3));g.drawImage(s.img,x0-s.w*grow/2,y0-s.w*grow/2,s.w*grow,s.w*grow)}
function buildLayer(){const A=states[0];let l=1e9,tp=1e9,rt=-1e9,bt=-1e9;
  for(const q of A.t){l=Math.min(l,q.x);tp=Math.min(tp,q.y);rt=Math.max(rt,q.x);bt=Math.max(bt,q.y)}
  l-=8;tp-=8;const w=rt-l+8,h=bt-tp+8,o=document.createElement('canvas');o.width=Math.ceil(w*dpr);o.height=Math.ceil(h*dpr);
  const g=o.getContext('2d');g.setTransform(dpr,0,0,dpr,-l*dpr,-tp*dpr);for(let n=0;n<N;n++)stamp(g,n,A.t[n].x,A.t[n].y);
  layer={img:o,x:l,y:tp,w:o.width/dpr,h:o.height/dpr}}
function rest(y){
  if(!layer)buildLayer();
  const A=states[0];x.drawImage(layer.img,layer.x,layer.y-y,layer.w,layer.h);
  if(still)return;
  moved.length=0;
  for(let n=0;n<N;n++){const p=P[n],q=A.t[n],dx=q.x+p.ox-mx,dy=q.y-y+p.oy-my,d2=dx*dx+dy*dy;
    let hot=0;
    if(d2<8100){const d=Math.sqrt(d2)||1,k=1-d/90;p.vx+=dx/d*k*k*.35;p.vy+=dy/d*k*k*.35;hot=k}
    p.vx-=p.ox*.05;p.vy-=p.oy*.05;p.vx*=.84;p.vy*=.84;p.ox+=p.vx;p.oy+=p.vy;p.hot=Math.max(hot,(p.hot||0)*.93);
    p.sx=q.x+p.ox;p.sy=q.y-y+p.oy;
    if(Math.abs(p.ox)+Math.abs(p.oy)>.6||p.hot>.12){moved.push(n);if(Math.random()<p.hot*.2)p.ch=p.ch==='0'?'1':'0'}}
  for(const n of moved){const q=A.t[n];x.clearRect(q.x-q.w/2,q.y-y-q.h/2,q.w,q.h)}
  for(const n of moved)stamp(x,n,P[n].sx,P[n].sy,P[n].hot);
  /* a few digits glint, so the portrait stays alive */
  if(sparks.length<70)sparks.push({n:Math.random()*N|0,t:0});
  for(let k=sparks.length-1;k>=0;k--){const s=sparks[k];if(++s.t>40){sparks.splice(k,1);continue}
    const q=A.t[s.n],g=sprite(P[s.n].ch,INK,q.s*1.25);x.globalAlpha=Math.sin(s.t/40*Math.PI)*Math.min(1,q.a*1.4);x.drawImage(g.img,q.x-g.w/2,q.y-y-g.w/2,g.w,g.w)}
  x.globalAlpha=1;
}
let FA=[],TX=[0,1];
function layout(){
  if(!photo.complete||!photo.naturalWidth)return;
  readTheme();
  W=document.documentElement.clientWidth;H=cv.clientHeight;dpr=Math.min(2,devicePixelRatio||1);
  cv.width=W*dpr;cv.height=H*dpr;
  WIPE=false;
  const PS=portraitState();SCATTER=scatterState();
  /* home: the portrait scatters as the hero scrolls away, then the digits gather word by word into the statement */
  states=feats.length?[PS,SCATTER,...feats.map((_,i)=>imageState(i))]:[PS,SCATTER,textState(PS)];
  if(feats.length)states.push(outroState());layer=null;
  const top=e=>e.getBoundingClientRect().top+scrollY,vh=innerHeight;
  /* each state holds between two scroll positions; digits travel in between */
  FA=feats.map(f=>[top(f)+vh*.05,top(f)+vh*1.05]);
  const sT=top(say),sH=say.offsetHeight;
  TX=[sT+vh*.02,sT+sH-vh*1.3];
  anchors=feats.length?[[0,vh*.08],[sT,sT+sH-vh*1.15],...FA]:[[0,vh*.08],[vh*.62,TX[0]],[TX[1],sT+sH-vh*1.02]];
  if(WIPE)buildGrids();
  /* after the last project the digits burst across the whole screen and fade out */
  if(feats.length){const e=anchors[anchors.length-1][1]+vh*.95;anchors.push([e,e])}
  dirty=true;
}
function where(y){
  for(let i=0;i<anchors.length;i++){const[a,b]=anchors[i];
    if(y<a){const p=anchors[i-1]?anchors[i-1][1]:0;return{i:i-1,f:clamp((y-p)/(a-p||1))}}
    if(y<=b)return{i,f:0}}
  return{i:anchors.length-1,f:0};
}
let mx=-999,my=-999,dirty=true,energy=0,tick=0,cvOp='',cvVis='';
addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;energy=90},{passive:true});
for(const ev of ['pointerup','pointercancel'])addEventListener(ev,e=>{if(e.pointerType!=='mouse'){mx=my=-999}});
/* keyboard: bring a featured project fully into view when its link takes focus */
document.addEventListener('focusin',e=>{const i=feats.indexOf(e.target.closest('.feat'));if(i>=0&&!still&&e.target.matches(':focus-visible'))scrollTo({top:anchors[i+2][0]+innerHeight*.5,behavior:'instant'})});
addEventListener('pointerdown',e=>{energy=120;for(const p of P){const dx=(p.sx||0)-e.clientX,dy=(p.sy||0)-e.clientY,d=Math.hypot(dx,dy)||1;if(d<140){p.vx+=dx/d*(1-d/140)*16;p.vy+=dy/d*(1-d/140)*16}}},{passive:true});

const fover=$('.fover'),stage=fover&&fover.querySelector('.fstage'),sImgs=stage?[...stage.querySelectorAll('img')]:[],wc=stage&&stage.querySelector('.wipe'),wx=wc&&wc.getContext('2d'),edge=stage&&stage.querySelector('.edge');let WIPE=false,grids=[],wcs=0,wipeDrawn=false;
const fnames=fover?[...fover.querySelectorAll('.names li')]:[],fcnt=fover&&fover.querySelector('.cnt');let fact=0;
/* ---------- binary wipe between featured projects ---------- */
function buildGrids(){
  const r=stage.getBoundingClientRect();if(!r.width)return;
  wc.width=Math.round(r.width*dpr);wc.height=Math.round(r.height*dpr);
  wcs=lite()?11:8;const cols=Math.ceil(r.width/wcs),rows=Math.ceil(r.height/wcs);
  grids=imgs.map(im=>{if(!im.complete||!im.naturalWidth)return null;
    const o=document.createElement('canvas');o.width=cols;o.height=rows;const g=o.getContext('2d',{willReadFrequently:true});
    const k=Math.max(cols/im.naturalWidth,rows/im.naturalHeight),sw=cols/k,sh=rows/k;
    g.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,0,0,cols,rows);
    return{cols,rows,d:g.getImageData(0,0,cols,rows).data}});
  wipeDrawn=true;
}
function wipeUI(y,vh){
  const n=FA.length,S=smooth(Math.min(clamp((y-FA[0][0])/(vh*.32)),clamp((FA[n-1][1]+vh*.04-y)/(vh*.16))));
  stage.style.opacity=S;
  let band=-1,bp=0;
  for(let j=1;j<n;j++){const s=FA[j-1][1],e=FA[j][0],p=smooth(clamp((y-s)/(e-s||1)));
    sImgs[j].style.clipPath=p>=1?'none':`inset(0 ${((1-p)*100).toFixed(2)}% 0 0)`;
    if(p>0&&p<1){band=j;bp=p}}
  drawWipe(band,bp);
  return S;
}
function drawWipe(j,p){
  const W2=wc.width/dpr,H2=wc.height/dpr;
  if(j<0||!grids[j]||!grids[j-1]){if(wipeDrawn){wx.setTransform(1,0,0,1,0,0);wx.clearRect(0,0,wc.width,wc.height);wipeDrawn=false}edge.style.opacity=0;return}
  wipeDrawn=true;
  wx.setTransform(dpr,0,0,dpr,0,0);wx.clearRect(0,0,W2,H2);
  const ex=p*W2,B=Math.min(110,W2*.16),G1=grids[j],G0=grids[j-1],cols=G1.cols,rows=G1.rows;
  edge.style.opacity=Math.sin(p*Math.PI);edge.style.transform=`translateX(${ex.toFixed(1)}px)`;
  wx.font=`700 ${wcs+1}px "Geist Mono",monospace`;wx.textAlign='center';wx.textBaseline='middle';
  const c0=Math.max(0,Math.floor((ex-B)/wcs)),c1=Math.min(cols-1,Math.ceil((ex+B)/wcs)),t0=performance.now()/90|0;
  const runs=new Map();
  for(let c=c0;c<=c1;c++){const cx=(c+.5)*wcs,d=cx-ex,t=1-Math.abs(d)/B;if(t<=0)continue;
    const G=d<0?G1:G0,keep=t*t;
    for(let r=0;r<rows;r++){const h=((c*73856093)^(r*19349663)^t0)>>>0;if((h%1000)/1000>keep*1.15)continue;
      const q=(r*cols+c)*4,col=(G.d[q]&224)<<16|(G.d[q+1]&224)<<8|(G.d[q+2]&224);
      let a=runs.get(col);if(!a){a=[];runs.set(col,a)}a.push(cx,(r+.5)*wcs,Math.min(1,t*1.25),h&1)}}
  /* behind the digits, the band is blanked to the page colour so it reads as data rather than image */
  const gr=wx.createLinearGradient(ex-B,0,ex+B,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,BG);gr.addColorStop(1,'rgba(0,0,0,0)');
  wx.globalAlpha=.85;wx.fillStyle=gr;wx.fillRect(ex-B,0,B*2,H2);
  for(const[col,a]of runs){wx.fillStyle='#'+col.toString(16).padStart(6,'0');for(let k=0;k<a.length;k+=4){wx.globalAlpha=a[k+2];wx.fillText(a[k+3]?'1':'0',a[k],a[k+1])}}
  wx.globalAlpha=1;
}
function ui(y){
  const vh=innerHeight;
  /* each word shows once its digits have landed (they arrive in sentence order), then the digits fade out under it */
  const f=clamp((y-TX[0])/(TX[1]-TX[0]||1)),nW=Math.max(1,words.length-1);
  if(!still)words.forEach((w,i)=>{const on=feats.length?i<clamp((y-(anchors[1][0]-vh*.5))/(say.offsetHeight-vh*.9))*words.length:f>=.72*i/nW+.24;w.classList.toggle('on',on);wf[i]+=((on?1:0)-wf[i])*.16});
  let solid=0,act=0;
  feats.forEach((f,i)=>{
    const[a,b]=FA[i],txt=f.querySelector('.txt'),img=f.querySelector('.shot img');
    if(still)return;
    const inT=clamp((y-(a-vh*.25))/(vh*.3)),outT=clamp((b+vh*.3-y)/(vh*.3));
    const o=smooth(Math.min(inT,outT));
    const r=smooth(Math.min(clamp((y-a)/(vh*.32)),clamp((b+vh*.04-y)/(vh*.16))));
    /* details rise from behind their masks once the section is in; they sink back as it leaves */
    txt.classList.toggle('in',o>.5);img.style.opacity=WIPE?0:r;
    f.querySelector('.stick').style.pointerEvents=o>.5?'':'none';
    if(y>=a-vh*.5)act=i;
    if(!WIPE)solid=Math.max(solid,r);
  });
  if(WIPE&&!still)solid=wipeUI(y,vh);
  /* the project list stays where it is; only the highlight moves to the current project */
  if(fover&&!still&&feats.length){const a=FA[0][0],b=FA[FA.length-1][1];
    fover.style.opacity=smooth(Math.min(clamp((y-(a-vh*.25))/(vh*.3)),clamp((b+vh*.3-y)/(vh*.3))));
    if(act!==fact){fact=act;fnames.forEach((li,j)=>li.classList.toggle('on',j===act));fcnt.textContent=act+1}}
  return solid;
}
/* frame-rate watchdog: if a "full" device can't keep up while the digits move, drop to the lite tier once */
let wT=0,wN=0,wS=0;
function watch(){const t=performance.now();if(wT&&t-wT<250){wS+=t-wT;wN++}wT=t;
  if(wN>=60){if(wS/wN>34&&!lite()){document.documentElement.dataset.fx='lite';built=0;layout()}wN=wS=0;wT=0;watch=()=>{}}}
function frame(){
  requestAnimationFrame(frame);
  if(!states.length||document.hidden)return;
  const y=scrollY;tick++;
  if(intro<1&&!still){drawIntro(y);return}
  const solid=ui(y);
  if(still){if(!dirty)return}
  const end=anchors[anchors.length-1][1]+innerHeight;
  const fade=still?1:1-solid;
  /* only touch the canvas's style when the value changes, so scrolling doesn't trigger style work every frame */
  const op=fade.toFixed(3),vis=(y>end&&!still)||fade<.01?'hidden':'visible';
  if(op!==cvOp){cvOp=op;cv.style.opacity=op}if(vis!==cvVis){cvVis=vis;cv.style.visibility=vis}
  if(vis==='hidden')return;
  const{i,f}=still?{i:0,f:0}:where(y),A=states[Math.max(0,i)],B=states[Math.min(states.length-1,i+1)];
  x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  if(i<=0&&f===0){rest(still?0:y);x.globalAlpha=1;dirty=false;return}
  watch();
  x.textAlign='center';x.textBaseline='middle';
  const size=A.size+(B.size-A.size)*f;
  x.font=`700 ${size.toFixed(2)}px "Geist Mono",monospace`;
  /* the portrait scrolls with the page until the digits break away */
  const lift=i<=0?-y:0;
  let last='';
  /* leaving the portrait: the cached layer fades while the digits lift off it */
  if(i===0&&f<.25){if(!layer)buildLayer();x.globalAlpha=1-f/.25;x.drawImage(layer.img,layer.x,layer.y-y,layer.w,layer.h)}
  for(let n=0;n<N;n++){
    const p=P[n],a=A.t[n],b=B.t[n];
    /* digits bound for the sentence travel word by word, in reading order */
    const wb=b.wi>=0?b:a.wi>=0?a:null,e=f?(wb?smooth(clamp((f-wb.lag)/.22)):smooth(clamp((f-p.lag)/.65))):0,swirl=Math.sin(e*Math.PI);
    const ay=a.y+(i<=0?lift:0);
    let px=a.x+(b.x-a.x)*e+(p.r1-.5)*swirl*(b.wi>=0?46:160),py=ay+(b.y-ay)*e+(p.r2-.5)*swirl*(b.wi>=0?46:160);
    if(calm){const k=e<.5;px=k?a.x:b.x;py=k?ay:b.y}
    if(!still&&!calm){
      const dx=px+p.ox-mx,dy=py+p.oy-my,d2=dx*dx+dy*dy;
      let hot=0;
      if(d2<8100){const d=Math.sqrt(d2)||1,k=(1-d/90);p.vx+=dx/d*k*k*5;p.vy+=dy/d*k*k*5;hot=k}
      p.vx-=p.ox*.05;p.vy-=p.oy*.05;p.vx*=.84;p.vy*=.84;p.ox+=p.vx;p.oy+=p.vy;
      p.hot=Math.max(hot,(p.hot||0)*.93);
      if(Math.random()<(swirl?.02:.002)+hot*.2)p.ch=p.ch==='0'?'1':'0';
      px+=p.ox;py+=p.oy;
    }
    p.sx=px;p.sy=py;
    if(i===0&&f<.25&&e===0)continue; /* still part of the fading layer */
    if(py<-20||py>H+20)continue;
    /* digits in flight dim so they never compete with the text */
    let al=clamp(a.a+(b.a-a.a)*e+(p.hot||0)*.6)*(1-(b.wi>=0?.2:.5)*swirl);
    al*=1-((a.wi>=0?wf[a.wi]*(1-e):0)+(b.wi>=0?wf[b.wi]*e:0));
    if(b.wi===-1&&a.wi!==-1)al*=(1-e)*(1-e)*(1-e); /* digits the sentence doesn't need dissolve early */
    if(calm)al=(e<.5?clamp(a.a)*(1-2*e)*(1-f)*(1-f):clamp(b.a)*(2*e-1))*(1-((a.wi>=0?wf[a.wi]*(1-e):0)+(b.wi>=0?wf[b.wi]*e:0)));
    if(n&1&&i>=0)continue; /* in flight, half the digits are enough */
    if(al<.03)continue;
    const portrait=i<=0&&e===0;
    let col;
    if(p.hot>.2)col=ACC;
    else if(portrait)col=INK;
    else col=((a.c[0]+(b.c[0]-a.c[0])*e)&224)<<16|((a.c[1]+(b.c[1]-a.c[1])*e)&224)<<8|((a.c[2]+(b.c[2]-a.c[2])*e)&224);
    if(portrait){x.globalAlpha=al;const g=sprite(p.ch,col,a.s);x.drawImage(g.img,px-g.w/2,py-g.w/2,g.w,g.w);continue}
    /* group the flying digits by colour, so the canvas changes fill colour a few hundred times a frame, not thousands */
    let q=buckets.get(col);if(!q){q=[];buckets.set(col,q)}q.push(px,py,al,n)
  }
  for(const[col,q]of buckets){x.fillStyle=typeof col==='number'?'#'+col.toString(16).padStart(6,'0'):col;
    for(let k=0;k<q.length;k+=4){x.globalAlpha=q[k+2];x.fillText(P[q[k+3]].ch,q[k],q[k+1])}}
  buckets.clear();
  x.globalAlpha=1;dirty=false;
}
const buckets=new Map();
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(layout,120)});
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{layout();requestAnimationFrame(frame)});
/* intro: digits arrive from a scatter (the terminal output) and settle into the portrait */
function drawIntro(y){
  intro=Math.min(1,intro+1/72);
  const A=SCATTER||states[1],B=states[0];
  x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle';
  x.font=`700 ${(B.size).toFixed(2)}px "Geist Mono",monospace`;let last='';
  for(let n=0;n<N;n++){const p=P[n],a=A.t[n],b=B.t[n];
    const e=smooth(clamp((intro-p.lag*.8)/.62));if(e<1&&(n&1))continue;
    const px=a.x+(b.x-a.x)*e,py=a.y+(b.y-y-a.y)*e,al=clamp(a.a+(b.a-a.a)*e);if(al<.03)continue;
    const col=e<.92?ACC:INK;if(col!==last){x.fillStyle=col;last=col}x.globalAlpha=al;x.fillText(p.ch,px,py)}
  x.globalAlpha=1;if(intro>=1){layer=null;dirty=true}
}
})();
