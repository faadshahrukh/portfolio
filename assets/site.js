/* Version E, "Terminal": shared behaviour for every page. Needs SITE (data.js). */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement,still=root.classList.contains('still');
/* calm = the device asks for reduced motion: the loader and page transitions still play (typing, progress, fades),
   but nothing slides, scales or flies */
const calm=root.classList.contains('calm');
const wait=ms=>new Promise(r=>setTimeout(r,still?0:ms));
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const B=SITE.base,PAGE=document.body.dataset.page;
/* phones: a shorter placeholder that fits the input */
{const q=document.getElementById('q'),mq=matchMedia('(max-width:480px)'),fit=()=>{if(q&&q.dataset.short){q.dataset.long=q.dataset.long||q.placeholder;q.placeholder=mq.matches?q.dataset.short:q.dataset.long}};fit();mq.addEventListener?.('change',fit)}
const pathOf=u=>{try{return new URL(u,location.href).pathname}catch(e){return u}};
const short=p=>{p=pathOf(p);return p.startsWith(B)?'/'+p.slice(B.length):p};

/* ---------- theme ---------- */
const themeBtns=$$('[data-theme-toggle]');
function setTheme(mode,announce){
  try{localStorage.setItem('theme',mode)}catch(e){}
  const dark=mode==='dark'||(mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme=dark?'dark':'light';
  themeBtns.forEach(b=>b.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme'));
  dispatchEvent(new Event('themechange'));
  if(announce)flash(`$ theme --${dark?'dark':'light'}`,'✓');
}
themeBtns.forEach(b=>b.addEventListener('click',()=>setTheme(root.dataset.theme==='dark'?'light':'dark',true)));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{let m='system';try{m=localStorage.getItem('theme')||'system'}catch(e){}if(m==='system')setTheme('system')});
setTheme((()=>{try{return localStorage.getItem('theme')||'system'}catch(e){return'system'}})());

/* shortcut label: ⌘K on Apple devices, Ctrl K elsewhere */
if(!/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent))$$('#askBtn .k').forEach(k=>k.textContent='Ctrl K');
/* ---------- clock + status ---------- */
const clock=()=>{const t=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit'});$$('[data-clock]').forEach(e=>e.textContent=t)};
clock();setInterval(clock,20000);

/* ---------- reveal ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
$$('.reveal').forEach(el=>io.observe(el));
/* home sections fade up one at a time as they enter the screen */
const sio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');sio.unobserve(e.target)}}),{threshold:.08,rootMargin:'0px 0px -8% 0px'});
$$('.sreveal').forEach(el=>sio.observe(el));

/* ---------- bar: menu sheet, Ask/terminal input ---------- */
const bar=$('.bar'),sheet=$('#sheet'),menuBtn=$('#menuBtn'),panel=$('#ask'),askBtn=$('#askBtn'),form=$('#form'),input=$('#q'),inner=$('#inner'),thread=$('#thread'),sugs=$('#sugs'),burger=$('#navBtn');
const dockLinks=$$('.dock>a,.dock .tool,.dock .menu');
function openSheet(on){sheet.classList.toggle('open',on);menuBtn.setAttribute('aria-expanded',on);sheet.inert=!on;if(on){toggleChat(false);setTimeout(()=>sheet.querySelector('a.on,a')?.focus(),60)}}
menuBtn.addEventListener('click',()=>openSheet(!sheet.classList.contains('open')));
sheet.inert=true;
document.addEventListener('click',e=>{if(sheet.classList.contains('open')&&!sheet.contains(e.target)&&!menuBtn.contains(e.target))openSheet(false)});
burger.inert=true;
function toggleChat(on){
  const inside=panel.contains(document.activeElement)||bar.contains(document.activeElement);
  panel.classList.toggle('open',on);bar.classList.toggle('chat',on);askBtn.setAttribute('aria-expanded',on);
  panel.inert=!on;form.inert=!on;burger.inert=!on;askBtn.inert=on;dockLinks.forEach(a=>a.inert=on);
  if(on){openSheet(false);setTimeout(()=>input.focus(),120)}else if(inside)setTimeout(()=>askBtn.focus({preventScroll:true}),40);
}
askBtn.onclick=()=>toggleChat(true);burger.onclick=$('#close').onclick=()=>toggleChat(false);
addEventListener('keydown',e=>{
  if($('#box.on'))return;
  if(e.key==='Escape'){if(panel.classList.contains('open'))toggleChat(false);if(sheet.classList.contains('open'))openSheet(false)}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggleChat(!panel.classList.contains('open'))}
});
const add=(cls,html,text)=>{const d=document.createElement('div');d.className='msg '+cls;if(html!=null)d.innerHTML=html;else d.textContent=text;inner.appendChild(d);thread.scrollTop=thread.scrollHeight;return d};
input.addEventListener('input',()=>input.classList.toggle('cmd',input.value.startsWith('/')||/^sudo\b/.test(input.value)));

/* ---------- commands ---------- */
const P=SITE.projects,PAGES=SITE.pages;
const hist=(()=>{try{return JSON.parse(sessionStorage.getItem('hist')||'[]')}catch(e){return[]}})();
const visited=(()=>{try{return JSON.parse(sessionStorage.getItem('visited')||'[]')}catch(e){return[]}})();
if(visited[visited.length-1]!==location.pathname){visited.push(location.pathname);try{sessionStorage.setItem('visited',JSON.stringify(visited.slice(-30)))}catch(e){}}
let hi=hist.length;
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'');
function lev(a,b){const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
function resolve(arg){
  const a=norm(arg.replace(/^\/+|\/+$/g,'').replace(/^work\//,''));if(!a)return null;
  if(/^(work|works|projects)$/.test(a))return{url:SITE.url('#work'),label:'/work'};
  const al={playground:'lab'}[a]||a;
  const pg=PAGES.find(p=>norm(p.id)===al||norm(p.label)===al);if(pg)return{url:pg.url,label:'/'+pg.id};
  const pr=P.find(p=>norm(p.slug)===a||norm(p.name)===a||norm(p.key)===a)||P.find(p=>norm(p.name).startsWith(a)||norm(p.key).startsWith(a));
  if(pr)return{url:pr.url,label:'/work/'+pr.slug};
  const po=SITE.posts.find(p=>norm(p.slug)===a);if(po)return{url:po.url,label:'/blog/'+po.slug};
  return null;
}
function nearest(arg){const a=norm(arg);let best=null,bd=9;for(const c of [...PAGES.map(p=>({k:p.id,url:p.url,label:'/'+p.id})),...P.map(p=>({k:p.slug,url:p.url,label:'/work/'+p.slug}))]){const d=lev(a,norm(c.k));if(d<bd){bd=d;best=c}}return bd<=3?best:null}
const HELP=[['/open <page|project>','go to a page or case study'],['/ls projects',`list all ${SITE.projects.length} projects`],['/ls posts','list blog posts'],['/cd ..','go up one level'],['/theme light|dark|system','change the theme'],['/resume','open the resume'],['/contact','write to Faad'],['/whoami','who is Faad'],['/history','pages visited this session'],['/clear','clear this panel'],['/help','this list']];
function run(raw){
  const line=raw.trim();const [cmd,...rest]=line.replace(/^\//,'').split(/\s+/);const arg=rest.join(' ');
  hist.push(line);hi=hist.length;if(line.startsWith('/'))logPush([{c:line.slice(1),o:''}]);try{sessionStorage.setItem('hist',JSON.stringify(hist.slice(-50)))}catch(e){}
  add('me cmd',null,line);
  const out=h=>add('out',h);
  switch((cmd||'').toLowerCase()){
    case 'help':return out(HELP.map(([c,d])=>`<b>${esc(c)}</b>  ${esc(d)}`).join('\n')+'\n\nAnything without a slash goes to Ask Faad.');
    case 'ls':
      if(/^posts?$/.test(arg))return out(SITE.posts.length?SITE.posts.map(p=>`<a href="${p.url}">${esc(p.slug)}</a>  ${esc(p.date)}`).join('\n'):'0 posts · first one coming soon');
      if(/^(projects?|work)?$/.test(arg))return out(P.map(p=>`${String(p.n).padStart(2,'0')}  <a href="${p.url}">${esc(p.slug)}</a>  <span>${esc(p.cat)}</span>`).join('\n'));
      if(/^pages?$/.test(arg))return out(PAGES.map(p=>`<a href="${p.url}">/${esc(p.id)}</a>`).join('  '));
      return out(`ls: ${esc(arg)}: no such directory. Try <b>/ls projects</b>.`);
    case 'open':case 'cd':case 'go':{
      if(cmd==='cd'&&(arg==='..'||arg==='../')){const parts=location.pathname.replace(/\/$/,'').split('/');parts.pop();const up=parts.join('/')+'/';return go(up.length>=B.length?up:B)}
      if(cmd==='cd'&&(!arg||arg==='~'||arg==='/'))return go(B);
      const r=resolve(arg);if(r)return go(r.url,r.label);
      const n=nearest(arg);return out(`${esc(cmd)}: ${esc(arg)}: not found${n?`. Did you mean <a href="${n.url}">${esc(n.label)}</a>?`:''}`);}
    case 'theme':{const m=/^(light|dark|system)$/.test(arg)?arg:(root.dataset.theme==='dark'?'light':'dark');setTheme(m);return out(`theme set to <b>${m}</b> ✓`)}
    case 'resume':return go(SITE.url('resume'));
    case 'contact':case 'mail':return go(SITE.url('contact'));
    case 'whoami':return out(esc(SITE.whoami));
    case 'history':return out(visited.map((p,i)=>`${String(i+1).padStart(3)}  <a href="${p}">${esc(short(p))}</a>`).join('\n')||'nothing yet');
    case 'clear':$$('#inner .msg').forEach(m=>m.remove());sugs.hidden=false;return;
    case 'sudo':if(/hire\s+faad/i.test(arg)){out('[sudo] permission granted. Opening a line to Faad…');return setTimeout(()=>go(SITE.url('contact')),700)}return out('sudo: nice try.');
    default:{const cmds=['help','ls','open','cd','theme','resume','contact','whoami','history','clear'];
      const near=cmds.map(c=>[c,lev(norm(cmd||''),c)]).sort((a,b)=>a[1]-b[1])[0];
      if(near&&near[1]<=2)return out(`zsh: command not found: ${esc(cmd)}\nDid you mean <b>/${near[0]}${arg?' '+esc(arg):''}</b>?`);
      const n=nearest(cmd||'');return out(`zsh: command not found: ${esc(cmd||'')}${n?`\nDid you mean <a href="${n.url}">${esc(n.label)}</a>?`:''}\nType <b>/help</b> for commands.`)}
  }
}
input.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp'&&hist.length&&(input.value===''||input.value.startsWith('/'))){e.preventDefault();hi=Math.max(0,hi-1);input.value=hist[hi]||'';input.classList.add('cmd')}
  else if(e.key==='ArrowDown'&&hist.length&&input.value.startsWith('/')){e.preventDefault();hi=Math.min(hist.length,hi+1);input.value=hist[hi]||''}
  else if(e.key==='Tab'&&input.value.startsWith('/')){e.preventDefault();const v=input.value.slice(1);
    const [c,...r]=v.split(' ');const cmds=HELP.map(h=>h[0].slice(1).split(' ')[0]);
    if(!r.length){const m=cmds.filter(x=>x.startsWith(c));if(m.length===1)input.value='/'+m[0]+' '}
    else{const a=r.join(' ');const opts=[...PAGES.map(p=>p.id),...P.map(p=>p.slug)].filter(x=>x.startsWith(a));if(opts.length)input.value='/'+c+' '+opts[0]}}
});

/* ---------- Ask Faad (same answers as the current site) ---------- */
let chat=[],busy=false,sample=null,turn=0;
(async()=>{try{if(window.claude&&claude.use)sample=await claude.use('sample')}catch(e){}})();
async function ask(text){
  if(busy||!text.trim())return;busy=true;const mine=turn;
  sugs.hidden=true;add('me',null,text);chat.push({role:'user',content:text});
  const a=add('ai thinking',null,'Thinking…');let answer='';
  const put=t=>{a.classList.remove('thinking');a.textContent=t;thread.scrollTop=thread.scrollHeight};
  try{if(!sample)throw new Error('offline');
    const res=await sample([{role:'user',content:SITE.profile+'\n\nConversation so far follows.'},{role:'assistant',content:'Understood.'},...chat],{cache:false,modelTier:'quick',onText:({text})=>put(text)});answer=res.text}
  catch(e){answer=SITE.fallback(text);const w=answer.split(' ');for(let i=still?w.length:1;i<=w.length&&mine===turn;i++){put(w.slice(0,i).join(' '));await wait(30)}}
  if(mine===turn){put(answer);chat.push({role:'assistant',content:answer})}
  busy=false;
}
form.addEventListener('submit',e=>{e.preventDefault();const v=input.value;input.value='';input.classList.remove('cmd');if(!v.trim())return;if(v.trim().startsWith('/')||/^sudo\s/i.test(v.trim()))run(v.trim());else ask(v)});
sugs.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.cmd||b.textContent;if(t.startsWith('/'))run(t);else ask(t)});
$('#reset').onclick=()=>{turn++;chat=[];$$('#inner .msg').forEach(m=>m.remove());sugs.hidden=false};
inner.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.origin===location.origin){e.preventDefault();toggleChat(false);go(a.href)}});

/* ---------- terminal strip (page transitions) ---------- */
const strip=$('#strip'),stx=strip.querySelector('.tx');
let flashT;
async function type(el,text,speed=14){if(still){el.textContent+=text;return}for(const ch of text){el.textContent+=ch;await wait(speed)}}
async function flash(cmd,ok){clearTimeout(flashT);stx.innerHTML='';const p=document.createElement('span');stx.append(p);strip.classList.add('on');await type(p,cmd,10);
  if(ok){const o=document.createElement('span');o.className='ok';o.textContent='  '+ok;stx.append(o)}flashT=setTimeout(()=>strip.classList.remove('on'),900)}
const prefetched=new Set();
function prefetch(url){const u=pathOf(url);if(prefetched.has(u)||u===location.pathname)return;prefetched.add(u);const l=document.createElement('link');l.rel='prefetch';l.href=u;document.head.append(l)}
const internal=a=>a&&a.origin===location.origin&&a.pathname.startsWith(B)&&!a.hash&&!a.hasAttribute('download')&&a.target!=='_blank'&&!/\.(xml|pdf|jpg|png)$/.test(a.pathname);
document.addEventListener('pointerover',e=>{const a=e.target.closest('a');if(internal(a))prefetch(a.href)},{passive:true});
document.addEventListener('focusin',e=>{const a=e.target.closest('a');if(internal(a))prefetch(a.href)});
let going=false;
/* ---------- terminal page transition ----------
   Clicking a link opens the terminal over the blurred page: recent commands, then the new page's own commands.
   The new page starts with the same terminal up, prints "ready", and the terminal clears away. */
const navEl=$('#nav'),ntx=navEl.querySelector('.tx');
const tlog=()=>{try{return JSON.parse(sessionStorage.getItem('tlog')||'[]')}catch(e){return[]}};
const logPush=items=>{try{sessionStorage.setItem('tlog',JSON.stringify([...tlog(),...items].slice(-12)))}catch(e){}};
const tline=(l,dim)=>`<div class="${dim?'h':''}"><span class="p">$ </span>${esc(l.c)}</div>${l.o?`<div class="ok${dim?' h':''}">  ✓ ${esc(l.o)}</div>`:''}`;
/* the whole hand-over takes about 2 s: ~1 s on the page you leave, ~1 s on the page you arrive at */
const LEAVE=900;
const pbar=(p,w=22)=>{const n=Math.round(p*w);return '['+'■'.repeat(n)+'·'.repeat(w-n)+'] '+String(Math.round(p*100)).padStart(3)+'%'};
const tween=(ms,fn)=>new Promise(res=>{const t0=performance.now();const f=now=>{const k=Math.min(1,(now-t0)/ms);fn(k);k<1?requestAnimationFrame(f):res()};requestAnimationFrame(f)});
async function go(url,label){
  const to=pathOf(url);if(going)return;
  /* a link to a section of this page (e.g. Work on the home page) just scrolls there */
  if(to===location.pathname&&url.includes('#')){const t=document.getElementById(url.split('#')[1]);if(t){t.closest('.afterfeat')?.classList.add('go');openSheet(false);toggleChat(false);t.scrollIntoView({behavior:still?'auto':'smooth'});history.replaceState(null,'','#'+t.id);return}}
  if(to===location.pathname&&!url.includes('#')){flash(`$ open ${short(to)}`,'✓ already here');return}
  going=true;openSheet(false);toggleChat(false);prefetch(to);
  const steps=[{c:`open ${label?label.replace(/^\//,''):short(to)}`,o:''},...(SITE.routes[to]||[]).map(([c,o])=>({c,o}))];
  const small=matchMedia('(max-width:900px),(pointer:coarse)').matches;
  const past=tlog().slice(small?-3:-5);
  try{sessionStorage.setItem('arrive',JSON.stringify({cmd:'$ '+steps[0].c,t:Date.now(),past,steps}))}catch(e){}
  ntx.innerHTML=past.map(l=>tline(l,true)).join('');
  const t0=performance.now();
  root.classList.add('leaving');navEl.classList.add('on');navEl.setAttribute('aria-hidden','false');
  if(still){ntx.insertAdjacentHTML('beforeend',steps.map(l=>tline(l)).join(''))}
  else{
    await wait(130);
    /* typing fills ~950 ms whatever the commands' length */
    const chars=steps.reduce((n,l)=>n+l.c.length,0),per=Math.max(3,Math.min(28,(500-steps.length*70)/chars));
    for(const l of steps){
      const d=document.createElement('div');d.innerHTML='<span class="p">$ </span><span></span><span class="cur"></span>';ntx.append(d);
      await type(d.children[1],l.c,per);d.lastChild.remove();
      if(l.o){await wait(40);const o=document.createElement('div');o.className='ok';o.textContent='  ✓ '+l.o;ntx.append(o)}
      await wait(40);
    }
    const pg=document.createElement('div');pg.className='pg';ntx.append(pg);
    const left=Math.max(200,LEAVE-(performance.now()-t0));
    await tween(left,k=>{pg.textContent=pbar(.7*(1-Math.pow(1-k,2)))});
  }
  logPush(steps);
  location.href=url;setTimeout(()=>{going=false;root.classList.remove('leaving')},4000);
}
window.__go=go;
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a');if(!internal(a))return;
  const lb=a.dataset.cmd;e.preventDefault();go(a.href,lb);
});
/* arriving: the terminal is already up (the head script added .arriving); finish it with real numbers, then clear away */
async function arrive(){
  let info=null;try{info=JSON.parse(sessionStorage.getItem('arrive')||'null');sessionStorage.removeItem('arrive')}catch(e){}
  const nav=performance.getEntriesByType('navigation')[0];
  if(root.classList.contains('arriving')&&info&&info.steps){
    const imgs=$$('main img').length,ms=nav?Math.round(nav.duration||nav.domContentLoadedEventEnd):0;
    ntx.innerHTML=(info.past||[]).map(l=>tline(l,true)).join('')+info.steps.map(l=>tline(l)).join('')+`<div class="pg">${pbar(.7)}</div>`;
    const pg=ntx.querySelector('.pg'),term=navEl.querySelector('.term');
    if(!still){
      await tween(160,k=>{pg.textContent=pbar(.7+.3*k)});
      ntx.insertAdjacentHTML('beforeend',`<div class="ok">  ✓ ready${imgs?' · '+imgs+' image'+(imgs>1?'s':''):''}${ms?' · '+ms+' ms':''}</div>`);
      await wait(60);
      /* the terminal folds back into the command button while the page settles in (~650 ms) */
      const c=$('.composer');
      if(c&&calm){term.style.transition='opacity .5s var(--ease)';requestAnimationFrame(()=>{term.style.opacity='0'})}
      else if(c){const r1=term.getBoundingClientRect(),r2=c.getBoundingClientRect();
        term.style.transition='transform .42s var(--ease),opacity .34s var(--ease) .06s,border-radius .42s var(--ease)';
        requestAnimationFrame(()=>{term.style.transform=`translate(${r2.left+r2.width/2-(r1.left+r1.width/2)}px,${r2.top+r2.height/2-(r1.top+r1.height/2)}px) scale(${r2.width/r1.width},${r2.height/r1.height})`;term.style.borderRadius='999px';term.style.opacity='0'})}
    }else{ntx.insertAdjacentHTML('beforeend','<div class="ok">  ✓ ready</div>');await wait(250)}
    requestAnimationFrame(()=>{root.classList.add('settle');root.classList.remove('arriving');navEl.classList.remove('on');navEl.setAttribute('aria-hidden','true');
      setTimeout(()=>{root.classList.remove('settle');term.style.cssText=''},460)});
    return;
  }
  root.classList.remove('arriving');
  if(!info&&nav&&nav.type==='back_forward')info={cmd:'$ cd -',t:0};
  if(!info||(info.t&&Date.now()-info.t>8000)||still)return;
  stx.innerHTML=`<span>${esc(info.cmd)}</span><span class="ok">  ✓ ready</span>`;
  strip.classList.add('on');await wait(650);strip.classList.remove('on');
}
addEventListener('pageshow',e=>{going=false;if(e.persisted){strip.classList.remove('on');navEl.classList.remove('on');root.classList.remove('arriving','leaving')}});

/* the browser's page transition can be skipped (e.g. a fast second click); that's fine, keep it quiet */
for(const ev of ['pageswap','pagereveal'])addEventListener(ev,e=>{const vt=e.viewTransition;if(vt){vt.ready?.catch(()=>{});vt.finished?.catch(()=>{});vt.updateCallbackDone?.catch(()=>{})}});
/* ---------- keyboard shortcuts: g + key ---------- */
let gPending=0;
addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='g'){gPending=Date.now();return}
  if(Date.now()-gPending<900){const m={h:'',w:'#work',p:'process',y:'lab',l:'lab',b:'blog',a:'about',c:'contact',r:'resume',n:'now'}[e.key];gPending=0;
    if(m!==undefined){e.preventDefault();go(m?SITE.url(m):B,m?'/'+m:'/')}}
  if(e.key==='/'&&!panel.classList.contains('open')){e.preventDefault();toggleChat(true);setTimeout(()=>{input.value='/';input.classList.add('cmd')},130)}
});

/* ---------- custom cursor (fine pointers only) ---------- */
const cur=$('#cur');
if(matchMedia('(pointer:fine)').matches&&cur){
  root.classList.add('cursor');
  let cx=-100,cy=-100,tx=-100,ty=-100;
  addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY},{passive:true});
  (function loop(){cx+=(tx-cx)*(still?1:.35);cy+=(ty-cy)*(still?1:.35);cur.style.transform=`translate(${cx}px,${cy}px)`;requestAnimationFrame(loop)})();
  document.addEventListener('mouseover',e=>{
    const v=e.target.closest('[data-view]'),t=!v&&e.target.closest('input,textarea'),l=!v&&!t&&e.target.closest('a,button,[role=button],label');
    cur.className=v?'view':t?'type':l?'link':'';cur.firstChild.textContent=v?v.dataset.view||'View':'';
  });
}

/* ---------- work index: the hovered project's image follows the pointer ---------- */
const peek=$('#peek');
if(peek&&matchMedia('(hover:hover) and (pointer:fine)').matches){const pim=peek.querySelector('img');let kx=0,ky=0,px=0,py=0,run=0;
  const step=()=>{kx+=(px-kx)*(still?1:.14);ky+=(py-ky)*(still?1:.14);peek.style.transform=`translate(${Math.min(kx+44,innerWidth-340)}px,${Math.max(8,ky-120)}px)`;run=peek.classList.contains('on')||Math.abs(px-kx)+Math.abs(py-ky)>.5?requestAnimationFrame(step):0};
  addEventListener('mousemove',e=>{px=e.clientX;py=e.clientY;if(!run)run=requestAnimationFrame(step)},{passive:true});
  document.addEventListener('mouseover',e=>{const a=e.target.closest('.rows a[data-img]');if(a){if(!peek.classList.contains('on')){kx=px;ky=py}if(pim.getAttribute('src')!==a.dataset.img)pim.src=a.dataset.img}peek.classList.toggle('on',!!a);if(!run)run=requestAnimationFrame(step)});
  addEventListener('scroll',()=>peek.classList.remove('on'),{passive:true})}

/* ---------- about: highlight the section you're reading in the jump links ---------- */
const jump=$('.ajump');
if(jump){const links=[...jump.querySelectorAll('a')],secs=links.map(a=>document.getElementById(a.hash.slice(1))).filter(Boolean);
  const spy=()=>{let k=-1;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.4)k=i});links.forEach((a,i)=>a.classList.toggle('on',i===k))};
  addEventListener('scroll',spy,{passive:true});spy();
  jump.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const t=document.getElementById(a.hash.slice(1));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:still?'auto':'smooth'});history.replaceState(null,'',a.hash)})}

/* ---------- home: the featured project is opened from a terminal ---------- */
const tw=$('[data-tw]');
if(tw){const ty=tw.querySelector('.ty'),lns=[...tw.querySelectorAll('.tout .ln')],meta=[...tw.querySelectorAll('.tmeta>*')],vals=[...tw.querySelectorAll('.ttags b')];let runId=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const typeIn=async(el,t,ms,id)=>{el.textContent='';for(let i=1;i<=t.length;i++){if(id!==runId)return;el.textContent=t.slice(0,i);await wait(ms)}};
  const after=$('.afterfeat');
  /* the rest of the home page appears only once the featured project has opened */
  const release=()=>{if(after&&!after.classList.contains('go')){after.classList.add('go');requestAnimationFrame(()=>after.querySelectorAll('.sreveal').forEach(el=>{sio.unobserve(el);sio.observe(el)}))}};
  const finish=()=>{release();ty.textContent=ty.dataset.t;vals.forEach(v=>v.textContent=v.dataset.t);tw.classList.add('open','done');lns.concat(meta).forEach(e=>e.classList.add('on'))};
  async function run(){const id=++runId;tw.classList.remove('open','done');lns.concat(meta).forEach(e=>e.classList.remove('on'));vals.forEach(v=>v.textContent='');
    await wait(350);await typeIn(ty,ty.dataset.t,70,id);if(id!==runId)return;
    for(const l of lns){await wait(380);if(id!==runId)return;l.classList.add('on')}
    await wait(300);tw.classList.add('open');await wait(700);
    for(const m of meta){if(id!==runId)return;m.classList.add('on');await wait(160)}
    release();
    for(const v of vals){if(id!==runId)return;await typeIn(v,v.dataset.t,22,id)}
    tw.classList.add('done')}
  /* arriving from a link to the work list (e.g. 'All work' on a case study): show everything at once */
  const deep=location.hash&&after&&after.querySelector(location.hash);
  if(still||deep||!('IntersectionObserver' in window)){finish();if(deep)requestAnimationFrame(()=>deep.scrollIntoView())}
  else{tw.classList.add('ready');ty.textContent='';if($('.afterfeat'))root.classList.add('js-gate');
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();run()}},{threshold:.2});io.observe(tw)}
  tw.querySelector('[data-rerun]').addEventListener('click',()=>{if(still)return;run()})}

/* ---------- home: other projects are listed by an 'ls' in a matching terminal ---------- */
const lsw=$('[data-ls]');
if(lsw){const cmd=lsw.querySelector('.lsc'),cnt=lsw.querySelector('.lsn'),rows=[...lsw.querySelectorAll('.rows li')];let lid=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function list(c){const id=++lid;rows.forEach(r=>r.classList.remove('on'));
    cmd.textContent='';for(let i=1;i<=c.length;i++){if(id!==lid)return;cmd.textContent=c.slice(0,i);await wait(24)}
    await wait(120);lsw.classList.add('listed');const vis=rows.filter(r=>!r.hidden);cnt.textContent=vis.length+' items';
    for(const r of vis){if(id!==lid)return;r.classList.add('on');await wait(55)}}
  if(still){rows.forEach(r=>r.classList.add('on'))}
  else{lsw.classList.add('ready');cmd.textContent='';
    const lio=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){lio.disconnect();list(cmd.dataset.t)}},{threshold:.15});lio.observe(lsw)}
  /* a flag re-runs the listing with that filter (the generic filter has already hidden the other rows) */
  lsw.querySelector('.filt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const f=b.dataset.f;
    setTimeout(()=>{if(still){cnt.textContent=rows.filter(r=>!r.hidden).length+' items';return}list(f==='all'?'ls --sort strongest':'ls --'+f)},0)})}

/* ---------- home writing: the preview follows the post you point at ---------- */
const wx=$('[data-wx]');
if(wx){const pv=wx.querySelector('.wprev'),items=[...wx.querySelectorAll('.wlist a')],parts=[...pv.querySelectorAll('[data-i]')];let cur=0;
  const pick=i=>{if(i===cur)return;cur=i;parts.forEach(e=>e.classList.toggle('on',+e.dataset.i===i));items.forEach(a=>a.classList.toggle('on',+a.dataset.i===i));
    const a=items[i];pv.href=a.href;pv.dataset.cmd=a.dataset.cmd};
  const wide=matchMedia('(hover:hover) and (min-width:861px)');
  items.forEach(a=>{a.addEventListener('mouseenter',()=>{if(wide.matches)pick(+a.dataset.i)});a.addEventListener('focus',()=>{if(wide.matches)pick(+a.dataset.i)})});}

/* ---------- lightbox ---------- */
const box=$('#box');let lbList=[],lbI=0,lbLast=null;
function lbRender(){const it=lbList[lbI],m=box.querySelector('.st .md');
  if(it.k==='vimeo')m.innerHTML=`<iframe src="https://player.vimeo.com/video/${it.id}?h=${it.hash}&autoplay=1&title=0&byline=0&portrait=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.t)}"></iframe>`;
  else if(it.k==='video')m.innerHTML=`<video src="${it.src}" autoplay muted loop playsinline controls></video>`;
  else m.innerHTML=`<img src="${it.src}" alt="${esc(it.t)}">`;
  box.querySelector('.n0').textContent=`${String(lbI+1).padStart(2,'0')} / ${String(lbList.length).padStart(2,'0')}`;
  box.querySelector('.cap').textContent=it.t;
  box.querySelector('.lk').innerHTML=it.k==='vimeo'?`<a href="https://vimeo.com/${it.id}/${it.hash}" target="_blank" rel="noopener">Watch on Vimeo ↗</a>`:'';
  box.querySelector('.p').hidden=lbI===0;box.querySelector('.n').hidden=lbI===lbList.length-1}
window.openLbx=(list,i)=>{lbList=list;lbI=Math.max(0,i);lbLast=document.activeElement;lbRender();box.classList.add('on');bar.classList.add('away');document.body.style.overflow='hidden';box.querySelector('.x').focus()};
function closeLbx(){if(!box.classList.contains('on'))return;box.classList.remove('on');bar.classList.remove('away');box.querySelector('.st .md').innerHTML='';document.body.style.overflow='';lbLast&&lbLast.focus({preventScroll:true})}
box.querySelector('.x').onclick=closeLbx;box.querySelector('.p').onclick=()=>{if(lbI>0){lbI--;lbRender()}};box.querySelector('.n').onclick=()=>{if(lbI<lbList.length-1){lbI++;lbRender()}};
box.addEventListener('click',e=>{if(e.target===box||e.target.classList.contains('st')||e.target.classList.contains('md'))closeLbx()});
addEventListener('keydown',e=>{if(!box.classList.contains('on'))return;if(e.key==='Escape')closeLbx();if(e.key==='ArrowRight')box.querySelector('.n').click();if(e.key==='ArrowLeft')box.querySelector('.p').click();
  if(e.key==='Tab'){const f=[...box.querySelectorAll('button:not([hidden]),a,iframe,video')];const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
let sx=null;box.addEventListener('pointerdown',e=>sx=e.clientX);box.addEventListener('pointerup',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>50)(e.clientX<sx?box.querySelector('.n'):box.querySelector('.p')).click();sx=null});
$$('[data-fig]').forEach(f=>{const list=$$('[data-fig]').map(x=>({k:'img',src:x.dataset.fig,t:x.dataset.title}));const i=list.findIndex(x=>x.src===f.dataset.fig);
  f.addEventListener('click',()=>openLbx(list,i));f.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLbx(list,i)}})});

/* ---------- grids: filters + hover focus (driven by pointer position, re-checked on scroll) ---------- */
$$('[data-filter]').forEach(group=>{
  const target=$(group.dataset.filter),cnt=group.querySelector('.cnt'),total=target.querySelectorAll('[data-tags]').length;
  group.addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(!b)return;const f=b.dataset.f;
    group.querySelectorAll('button[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    let shown=0;target.querySelectorAll('[data-tags]').forEach(t=>{const on=f==='all'||t.dataset.tags.split(' ').includes(f);t.hidden=!on;if(on)shown++});
    $$(`[data-feats="${group.dataset.filter}"]`).forEach(fe=>fe.classList.toggle('off',f!=='all'));
    target.querySelectorAll('[data-feat]').forEach(t=>{if(f==='all')t.hidden=true});
    if(cnt)cnt.textContent=f==='all'?cnt.dataset.all:`${shown} of ${total}`;
    dispatchEvent(new Event('gridchange'));
  });
});
const canHover=matchMedia('(hover:hover)');let lastPt=null,hoverRaf=0,curHover=null;
function setHover(t){if(t===curHover)return;$$('.tile.hl').forEach(n=>n.classList.remove('hl'));$$('.bp.dim').forEach(n=>n.classList.remove('dim'));
  if(t){t.classList.add('hl');t.closest('.bp')?.classList.add('dim')}curHover=t}
function hoverAt(){if(!lastPt||!canHover.matches)return;const el=document.elementFromPoint(lastPt[0],lastPt[1]);setHover(el&&el.closest('.bp .tile:not([hidden])'))}
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;lastPt=[e.clientX,e.clientY];hoverAt()},{passive:true});
addEventListener('scroll',()=>{if(lastPt&&!hoverRaf)hoverRaf=requestAnimationFrame(()=>{hoverRaf=0;hoverAt()})},{passive:true});
root.addEventListener('mouseleave',()=>{lastPt=null;setHover(null)});

/* ---------- lab: play a game or experiment full-screen, right on the page ---------- */
const player=$('#player');
if(player){const fr=player.querySelector('iframe'),cur=$('#cur');let opener=null;
  const open=b=>{opener=b;const theme=root.dataset.theme==='dark'?'dark':'light',u=b.dataset.play+(b.dataset.play.includes('?')?'&':'?')+'theme='+theme;
    player.querySelector('#pl-t').textContent=b.dataset.title;player.querySelector('.ptag').textContent=b.dataset.tag;player.querySelector('.pnew').href=u;fr.title=b.dataset.title;fr.src=u;
    player.showModal();if(cur)player.appendChild(cur);setTimeout(()=>{try{fr.focus()}catch(e){}},200)};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-play]');if(b){e.preventDefault();open(b)}});
  player.addEventListener('click',e=>{if(e.target===player||e.target.closest('[data-close]'))player.close()});
  player.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();player.close()}});
  /* over the game the page's custom cursor can't follow, so it steps aside */
  fr.addEventListener('mouseenter',()=>{if(cur)cur.style.opacity=0});fr.addEventListener('mouseleave',()=>{if(cur)cur.style.opacity=''});
  addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.lab==='close'&&player.open)player.close()});
  player.addEventListener('close',()=>{fr.src='about:blank';if(cur){cur.style.opacity='';document.body.appendChild(cur)}opener?.focus({preventScroll:true})});
  /* hide a section heading when the filter leaves it empty */
  addEventListener('gridchange',()=>$$('.lsec').forEach(sec=>{sec.hidden=![...sec.querySelectorAll('[data-tags]')].some(t=>!t.hidden)}))}

/* ---------- lab grid ---------- */
const pgal=$('#pgal');
if(pgal){
  const vidIO=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&!still)v.play().catch(()=>{});else v.pause()}),{threshold:.3});
  pgal.querySelectorAll('video').forEach(v=>vidIO.observe(v));
  const items=[...pgal.querySelectorAll('.gi')];
  /* justified rows: every row fills the width, every image keeps its own shape */
  function layoutPlay(){const W=Math.floor(pgal.getBoundingClientRect().width)-1;if(W<1)return;const gap=parseFloat(getComputedStyle(pgal).columnGap)||22;
    const vis=items.filter(x=>!x.hidden);
    if(W<600){vis.forEach(el=>{el.style.width='100%';el.style.flexGrow=''});return}
    const target=W>=1200?340:W>=900?300:240,rows=[[]];let sum=0;
    vis.forEach(el=>{rows[rows.length-1].push(el);sum+=+el.dataset.ar;if(sum*target+gap*(rows[rows.length-1].length-1)>=W){rows.push([]);sum=0}});
    if(!rows[rows.length-1].length)rows.pop();
    /* a lone, short last image joins the row above instead of hanging on its own */
    const L=rows[rows.length-1];if(rows.length>1&&L.length===1&&+L[0].dataset.ar*target<W*.6)rows[rows.length-2].push(rows.pop()[0]);
    rows.forEach((r,i)=>{const S=r.reduce((t,el)=>t+ +el.dataset.ar,0),full=(W-gap*(r.length-1))/S,h=i===rows.length-1&&full>target*1.4?target:full;
      r.forEach(el=>{el.style.width=Math.floor(+el.dataset.ar*h*100)/100+'px'})})}
  new ResizeObserver(layoutPlay).observe(pgal);addEventListener('gridchange',layoutPlay);
  items.forEach(el=>{const open=()=>{const vis=items.filter(x=>!x.hidden);openLbx(vis.map(x=>JSON.parse(x.dataset.item)),vis.indexOf(el))};
    el.addEventListener('click',open);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});
}

/* ---------- work grid columns ---------- */
/* pick the widest column count that leaves no lone tile on the last row (9 tiles: 3 rows of 3, not 4+4+1) */
$$('.bp[data-cols]').forEach(g=>{const fit=()=>{const W=g.clientWidth,max=W>=1000?4:W>=640?3:W>=420?2:1;
    const n=[...g.querySelectorAll('[data-tags]')].filter(t=>!t.hidden).length;let c=max;
    if(max>2&&n%max===1){for(let k=max-1;k>=2;k--){if(n%k===0||n%k>=k-1){c=k;break}}}
    g.style.setProperty('--cols',c)};
  const ro=new ResizeObserver(fit);ro.observe(g);addEventListener('gridchange',fit)});

/* ---------- contact composer ---------- */
const cf=$('#compose');
if(cf)cf.addEventListener('submit',e=>{e.preventDefault();const d=new FormData(cf);const name=d.get('name')||'',from=d.get('email')||'',msg=d.get('message')||'',subj=d.get('subject')||'Hello from your portfolio';
  const body=`${msg}\n\n— ${name}${from?' ('+from+')':''}`;flash('$ mail faadshahrukh@gmail.com','✓ opening your email app');
  setTimeout(()=>location.href=`mailto:faadshahrukh@gmail.com?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`,500)});

/* ---------- Drop a note: a short enquiry form that hands off to email or WhatsApp ---------- */
const note=$('#note'),nform=$('#noteForm');
if(note&&nform){
  /* the dialog sits in the browser's top layer, above everything else; the custom cursor moves inside it while it's open so it stays visible */
  const cur=$('#cur');
  const open=()=>{note.showModal();if(cur)note.appendChild(cur);setTimeout(()=>nform.querySelector('[name=name]').focus(),60)};
  note.addEventListener('close',()=>{if(cur)document.body.appendChild(cur)});
  document.addEventListener('click',e=>{if(e.target.closest('[data-note]')){e.preventDefault();open()}});
  note.addEventListener('click',e=>{if(e.target===note||e.target.closest('[data-close]'))note.close()});
  note.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();note.close()}});
  const read=()=>{const d=new FormData(nform);return{topic:d.get('topic')||'',name:(d.get('name')||'').trim(),reach:(d.get('reach')||'').trim(),details:(d.get('details')||'').trim()}};
  const ok=v=>{const good=v.name&&v.reach&&v.details;nform.querySelector('.nerr').hidden=!!good;if(!good)nform.querySelector(['[name=name]','[name=reach]','[name=details]'][[v.name,v.reach,v.details].findIndex(x=>!x)]).focus();return good};
  const text=v=>`${v.details}\n\nTopic: ${v.topic}\nFrom: ${v.name}\nReach me at: ${v.reach}`;
  nform.addEventListener('submit',e=>{e.preventDefault();const v=read();if(!ok(v))return;note.close();
    location.href=`mailto:${SITE.email||'faadshahrukh@gmail.com'}?subject=${encodeURIComponent(v.topic+' · from '+v.name)}&body=${encodeURIComponent(text(v))}`});
  nform.addEventListener('input',()=>{const v=read();if(v.name&&v.reach&&v.details)nform.querySelector('.nerr').hidden=true});
  const wa=nform.querySelector('[data-wa]');
  if(wa)wa.addEventListener('click',()=>{const v=read();if(!ok(v))return;note.close();window.open(`https://wa.me/${SITE.wa}?text=${encodeURIComponent('Hi Faad! '+text(v))}`,'_blank','noopener')});
}

/* ---------- 404: suggest the closest page ---------- */
const nf=$('#nf');
if(nf){const asked=short(location.pathname).replace(/^\//,'').replace(/\/$/,'')||'?';nf.querySelectorAll('.asked').forEach(e=>e.textContent=asked);
  const n=nearest(asked.split('/').pop());nf.querySelector('.sug').innerHTML=n?`Did you mean <a href="${n.url}">${esc(n.label)}</a>?`:`Try <a href="${SITE.url('#work')}">/work</a> or <a href="${B}">/home</a>.`}

/* ---------- first-visit loader ----------
   Types the "run" at a readable pace, then waits for the visitor to start.
   Any key or click while it runs fast-forwards to the start prompt; Skip goes straight in. */
async function boot(){
  const el=$('#boot');window.__bootStarted=true;
  if(!el)return arrive();
  if(!window.__bootPending){el.remove();window.__bootPending=false;dispatchEvent(new Event('boot:skip'));return arrive()}
  const tx=el.querySelector('.tx'),term=el.querySelector('.term'),skipb=el.querySelector('.skipb');
  let done=false,fast=false,ready=false;
  const pause=ms=>fast?Promise.resolve():wait(ms);
  const typeIn=async(c,text,ms)=>{for(const ch of text){if(fast){c.textContent+=text.slice(c.textContent.length);return}c.textContent+=ch;await wait(ms)}};
  try{sessionStorage.removeItem('arrive')}catch(e){}
  const cleanup=()=>removeEventListener('keydown',onKey,true);
  /* hand-off: the window shrinks into the Ask/terminal button */
  const start=()=>{if(done)return;done=true;cleanup();
    const r1=term.getBoundingClientRect(),r2=$('.composer').getBoundingClientRect();
    if(!calm)term.style.transform=`translate(${r2.left+r2.width/2-(r1.left+r1.width/2)}px,${r2.top+r2.height/2-(r1.top+r1.height/2)}px) scale(${r2.width/r1.width},${r2.height/r1.height})`;
    if(!calm)term.style.borderRadius='999px';term.style.opacity='0';el.classList.add('gone');
    dispatchEvent(new Event('boot:handoff'));
    setTimeout(()=>{el.remove();window.__bootPending=false;$('#main')?.focus?.({preventScroll:true})},800)};
  const onKey=e=>{if(done||e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return;
    if(ready){e.stopPropagation();if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();start()}return}
    e.preventDefault();e.stopPropagation();fast=true};
  addEventListener('keydown',onKey,true);
  skipb.onclick=e=>{e.stopPropagation();start()};
  el.addEventListener('click',e=>{if(done||e.target.closest('.skipb'))return;if(ready)start();else fast=true});
  const line=async(html,cmd,ms=34)=>{const d=document.createElement('div');tx.append(d);if(cmd){const s=document.createElement('span');s.className='p';s.textContent='$ ';d.append(s);const c=document.createElement('span');d.append(c);await typeIn(c,cmd,ms)}else d.innerHTML=html;return d};
  const feat=P.filter(p=>p.featured);
  await pause(200);
  await line(null,'connect '+location.host+B.replace(/\/$/,''),16);await pause(220);
  await line(`<span class="ok">  ✓ connected</span> <span class="dim">· ${P.length} projects · 4 design systems</span>`);await pause(260);
  await line(null,'ls projects --sort strongest',16);await pause(160);
  await line(`<span class="dim">  → ${feat.map(p=>esc(p.name)).join(' · ')} · +${P.length-feat.length} more</span>`);
  const shots=document.createElement('div');shots.className='shots';
  shots.innerHTML=feat.map(p=>`<div class="shot"><pre></pre><img alt="" src="${p.thumb}"></div>`).join('');tx.append(shots);
  /* ASCII first, then the real image sharpens out of it */
  const ramp=' .:-=+*#%@';
  await Promise.all([...shots.children].map(s=>new Promise(res=>{const im=s.querySelector('img');const draw=()=>{try{
      const cols=70,rows=34,c=document.createElement('canvas');c.width=cols;c.height=rows;const g=c.getContext('2d',{willReadFrequently:true});
      const r=Math.max(cols/im.naturalWidth,rows*1.0/im.naturalHeight);const w=im.naturalWidth*r,h=im.naturalHeight*r;g.drawImage(im,(cols-w)/2,(rows-h)/2,w,h);
      const d=g.getImageData(0,0,cols,rows).data;let out='';const dark=root.dataset.theme==='dark';
      for(let y=0;y<rows;y++){for(let x=0;x<cols;x++){const q=(y*cols+x)*4;let L=(d[q]*.3+d[q+1]*.59+d[q+2]*.11)/255;if(!dark)L=1-L;out+=ramp[Math.min(9,Math.floor(L*10))]}out+='\n'}
      s.querySelector('pre').textContent=out}catch(e){}res()};
    if(im.complete&&im.naturalWidth)draw();else{im.onload=draw;im.onerror=res;setTimeout(res,600)}})));
  await pause(450);
  [...shots.children].forEach((s,i)=>fast?s.classList.add('sharp'):setTimeout(()=>s.classList.add('sharp'),i*120));
  await pause(600);
  await line(null,'portfolio.build --theme '+(root.dataset.theme)+' --accent #0044FF',16);await pause(200);
  await line(`<span class="ok">  ✓ grid  ✓ case studies  ✓ lab  ✓ blog  ✓ portrait</span>`);await pause(250);
  if(done)return;
  /* wait for the visitor */
  ready=true;skipb.hidden=true;
  const d=document.createElement('div');d.className='go';
  const touch=matchMedia('(hover:none)').matches;
  d.innerHTML=`<span class="p">$ </span><span>open ${esc(short(location.pathname))}</span>
<button type="button" class="gob"><span class="ar">&gt;</span> ${touch?'tap to start':'press enter to start'}<span class="cur"></span></button>`;
  tx.append(d);const gob=d.querySelector('.gob');gob.onclick=e=>{e.stopPropagation();start()};
  gob.focus({preventScroll:true});
}
boot();
})();
