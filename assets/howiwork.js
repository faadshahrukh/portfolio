/* How I work: Faad's six steps (from his resume), played on an example website, web app or mobile app.
   The products, messages, notes and numbers in the stage are illustrations; the stage labels them "Example". */
(()=>{
const root=document.querySelector('#how');if(!root)return;
const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const still=document.documentElement.classList.contains('still')||document.documentElement.classList.contains('calm');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MODES=['explore','research','analysis','wire','design','test'];
const DUR=[6000,5600,6000,4400,4400,9500];
const svg=(d,box=24)=>`<svg viewBox="0 0 ${box} ${box}" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON={
 home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
 approve:'M9 4h6v3H9zM7 5H5v15h14V5h-2M8.5 13l2.5 2.5 4.5-5',
 time:'M12 4a8 8 0 1 0 .01 0M12 8v4l3 2',
 pay:'M3 6h18v12H3zM3 10h18M7 15h4',
 leave:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
 stock:'M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10',
 claim:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
 report:'M5 20v-7M12 20V5M19 20v-10',
 people:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 3.5 6',
 check:'M5 12.5l4.5 4.5L19 7.5'
};
const POINTER='<svg class="pointer" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 1l13 7-6 1.6L6 16z" fill="#fff" stroke="#07090c"/></svg>';
const TICK=svg('M2 6.5 5 9l5-6',12);

/* ---------- the three example products ---------- */
const TYPES={
 website:{
  eg:'Example project · a studio’s marketing website',
  brief:'Hi Faad, our website looks dated and people leave before they get in touch. Could you redesign it?',
  chips:[['Goal','More enquiries'],['Audience','Small-business owners'],['Market','Three local rivals']],
  notes:[['Interview','“I couldn’t tell what they actually do.”','-1.2deg'],['Survey','Most visits come from phones.','1deg'],['Competitors','Rivals show what things cost up front.','.8deg'],['Analytics','Visitors leave on the services page.','-.7deg']],
  flow:['Home','Services','Pricing','Contact'],pain:1,
  bad:'Services read like jargon, so people leave before Contact.',
  good:'Plain-language services, clear packages and one call to action.',
  fb:'Find the right package and book a call.',
  build:website
 },
 webapp:{
  eg:'Example project · an ERP approvals dashboard',
  brief:'Hi Faad, approvals in our ERP take forever. Managers miss requests and staff keep chasing them.',
  chips:[['Goal','Faster approvals'],['Audience','Managers and staff'],['Market','Off-the-shelf ERPs']],
  notes:[['Interview','“I approve things from email because the ERP is too slow.”','-1deg'],['Survey','Requests wait days for a manager.','1.1deg'],['Competitors','Newer tools approve in one click.','.6deg'],['Analytics','An approval takes six screens.','-.9deg']],
  flow:['Log in','Dashboard','Menus','Request','Approve'],pain:2,
  bad:'Requests are buried three menus deep.',
  good:'One approvals queue on the dashboard, one click per request.',
  fb:'Clear the approvals queue from the dashboard.',
  build:webapp
 },
 mobile:{
  eg:'Example project · an ERP mobile app',
  brief:'Hi Faad, our ERP only works well on a desktop. Could you help us design a mobile app?',
  chips:[['Goal','ERP on the go'],['Audience','Field and office staff'],['Market','Desktop-only ERPs']],
  notes:[['Interview','“I can’t check in when I’m on site.”','-1.1deg'],['Survey','Managers approve from their phones anyway.','.9deg'],['Competitors','Rival apps cover leave and payroll.','.7deg'],['Analytics','Most logins happen before 10 am.','-.8deg']],
  flow:['Open laptop','Log in','Find request','Approve'],pain:0,
  bad:'Nothing works away from a desk.',
  good:'Three tabs on the phone: approvals, home and attendance.',
  fb:'Approve a request and check in from the site.',
  build:mobile
 }
};

/* ---------- device builders: each returns {html, init(el) → {tour:[], tap(btn), reset()}} ---------- */
function website(){
  const html=`<div class="win"><div class="wbar"><i></i><i></i><i></i><span class="url bl">example-studio.com</span></div>
<div class="wbody"><nav class="nv bl"><b>Example Studio</b><span>Services</span><span>Packages</span><span>Work</span><button type="button" class="cta" data-a="book">Book a call</button></nav>
<div class="hero2"><div class="ht bl"><h4>Websites that bring in customers.</h4><p>Strategy, design and build for small businesses, in plain language.</p>
<div class="btns"><button type="button" class="cta" data-a="book">Book a call</button><button type="button" class="gb" data-a="packages">See packages</button></div></div><div class="himg bl"></div></div>
<div class="cards">${[['Starter','A clear one-page site','2 weeks'],['Growth','Pages, blog and booking','4 weeks'],['Custom','Built around your process','Let’s talk']].map(([a,b,c])=>`<div class="bl" data-card><b>${a}</b><small>${b}</small><span class="em">${c}</span></div>`).join('')}</div>
</div><div class="wtoast" role="status">${TICK}<span></span></div></div>${POINTER}`;
  return{html,init(el){
    const toast=el.querySelector('.wtoast'),cards=[...el.querySelectorAll('[data-card]')];let tt=0;
    const note=t=>{clearTimeout(tt);toast.lastElementChild.textContent=t;toast.classList.add('on');tt=setTimeout(()=>toast.classList.remove('on'),1800)};
    return{
      tour:[()=>el.querySelector('.gb'),()=>cards[1],()=>el.querySelector('.ht .cta')],
      tap(b){if(b.dataset.a==='packages'){cards.forEach(c=>c.classList.remove('hl'));cards[1].classList.add('hl');note('Packages')}
        else if(b.dataset.card!==undefined){cards.forEach(c=>c.classList.toggle('hl',c===b));note(b.querySelector('b').textContent+' selected')}
        else if(b.dataset.a==='book')note('Call booked')},
      reset(){cards.forEach(c=>c.classList.remove('hl'));clearTimeout(tt);toast.classList.remove('on')}
    }}};
}
function webapp(){
  const rows=[['Leave request','Operations · 2 days'],['Expense claim','Sales · travel'],['Purchase order','Warehouse · supplies']];
  const html=`<div class="win"><div class="wbar"><i></i><i></i><i></i><span class="url bl">erp.example.com/approvals</span></div>
<div class="wapp"><aside class="side bl"><b class="logo">◆ Example ERP</b>
${[['Overview','home'],['Approvals','approve',1],['Reports','report'],['People','people']].map(([l,k,on])=>`<button type="button"${on?' aria-current="page"':''}>${svg(ICON[k])}<span>${l}</span>${on?'<span class="bd" data-count>3</span>':''}</button>`).join('')}</aside>
<div class="wmain"><div class="wtop"><div class="hd bl"><small>Waiting for you</small><strong>Approvals</strong></div><div class="srch bl">Search requests</div></div>
<div class="kpis"><div class="kpi acc bl"><small>Waiting</small><b data-count>3</b></div><div class="kpi bl"><small>Approved this week</small><b data-done>24</b></div><div class="kpi bl"><small>Average wait</small><b>4h</b></div></div>
<div class="rows">${rows.map(([a,b])=>`<div class="rw bl"><span>${a}</span><small>${b}</small><button type="button" class="act" aria-pressed="false" aria-label="Approve ${a.toLowerCase()}">${svg(ICON.check)}<span>Approve</span></button></div>`).join('')}</div>
</div></div><div class="wtoast" role="status">${TICK}<span></span></div></div>${POINTER}`;
  return{html,init(el){
    const toast=el.querySelector('.wtoast'),acts=[...el.querySelectorAll('.act')];let tt=0;
    const sync=()=>{const w=acts.filter(b=>b.getAttribute('aria-pressed')==='false').length;el.querySelectorAll('[data-count]').forEach(e=>e.textContent=w);el.querySelector('[data-done]').textContent=24+3-w};
    const note=t=>{clearTimeout(tt);toast.lastElementChild.textContent=t;toast.classList.add('on');tt=setTimeout(()=>toast.classList.remove('on'),1800)};
    return{
      tour:acts.map(b=>()=>b),
      tap(b){if(!b.classList.contains('act'))return;const on=b.getAttribute('aria-pressed')==='false';b.setAttribute('aria-pressed',on);b.lastElementChild.textContent=on?'Approved':'Approve';sync();if(on)note('Approved')},
      reset(){acts.forEach(b=>{b.setAttribute('aria-pressed','false');b.lastElementChild.textContent='Approve'});sync();clearTimeout(tt);toast.classList.remove('on')}
    }}};
}
function mobile(){
  const TABS=[['Approvals','approve'],['Home','home'],['Attendance','time']];
  const hd=(a,b)=>`<div class="hd bl"><small>${a}</small><strong>${b}</strong></div>`;
  const req=(t,d)=>`<div class="req bl"><p>${t}<small>${d}</small></p><button type="button" class="act" aria-pressed="false" aria-label="Approve ${t.toLowerCase()}">${svg(ICON.check)}</button></div>`;
  const SCREENS=[
   hd('Waiting for you','Approvals')+req('Leave request','2 days · Operations')+req('Expense claim','Travel · Sales')+req('Purchase order','Supplies · Warehouse')+'<div class="line bl"><span>Approved items<small>Move to history</small></span><span>→</span></div>',
   hd('Good morning','Your workspace')+'<div class="hero-card bl"><span>Approvals<br>waiting</span><b data-count>3</b></div><div class="mods">'+[['Payroll','pay'],['Leave','leave'],['Attendance','time'],['Inventory','stock'],['Expenses','claim'],['Reports','report']].map(([l,k])=>`<div class="bl">${svg(ICON[k])}<span>${l}</span></div>`).join('')+'</div><div class="line bl"><span>Payslip ready<small>View this month</small></span><span>→</span></div>',
   hd('Today','Attendance')+'<div class="clock bl"><div class="dial"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17" pathLength="100"/></svg><b data-hrs>--:--</b></div><button type="button" class="punch" aria-pressed="false">Check in</button></div><div class="week bl">'+[['M',70],['T',86],['W',62],['T',92],['F',48]].map(([d,h])=>`<span><i style="--b:${h}%"></i>${d}</span>`).join('')+'</div>'
  ];
  const html=`<div class="mob" role="group" aria-label="Example ERP mobile app drawn in code">${SCREENS.map((body,i)=>`<div class="phn" data-i="${i}"><div class="scr"><div class="status"><i></i></div><div class="body">${body}</div><div class="tabs">${TABS.map(([l,k],j)=>`<button type="button" data-t="${j}"${i===j?' aria-current="page"':''}>${svg(ICON[k])}<span>${l}</span></button>`).join('')}</div></div></div>`).join('')}<div class="toast" role="status">${TICK}<span></span></div></div>${POINTER}`;
  return{html,init(el){
    const phones=[...el.querySelectorAll('.phn')],toast=el.querySelector('.toast'),punch=el.querySelector('.punch'),acts=[...el.querySelectorAll('.act')];let cur=1,tt=0;
    const show=n=>{cur=n;phones.forEach((ph,i)=>{let d=i-n;if(d>1)d-=3;if(d<-1)d+=3;ph.dataset.p=d})};
    const sync=()=>{el.querySelector('[data-count]').textContent=acts.filter(b=>b.getAttribute('aria-pressed')==='false').length};
    const note=t=>{clearTimeout(tt);toast.lastElementChild.textContent=t;toast.classList.add('on');tt=setTimeout(()=>toast.classList.remove('on'),1800)};
    const checkIn=on=>{punch.setAttribute('aria-pressed',on);punch.textContent=on?'Checked in':'Check in';el.querySelector('[data-hrs]').textContent=on?'09:02':'--:--';el.querySelector('.dial .v').style.setProperty('--v',on?72:0)};
    show(1);
    return{
      tour:[()=>phones[cur].querySelector('[data-t="0"]'),()=>acts[0],()=>phones[cur].querySelector('[data-t="2"]'),()=>punch,()=>phones[cur].querySelector('[data-t="1"]')],
      tap(b){if(b.dataset.t!==undefined)show(+b.dataset.t);
        else if(b.classList.contains('act')){const on=b.getAttribute('aria-pressed')==='false';b.setAttribute('aria-pressed',on);sync();if(on)note('Approved')}
        else if(b===punch){const on=punch.getAttribute('aria-pressed')==='false';checkIn(on);if(on)note('Checked in')}},
      reset(){acts.forEach(b=>b.setAttribute('aria-pressed','false'));sync();checkIn(false);show(1);clearTimeout(tt);toast.classList.remove('on')},
      inactive(live){phones.forEach((ph,i)=>ph.inert=!(live&&i===cur))}
    }}};
}

/* ---------- player ---------- */
const stg=$('.stg'),eg=$('.eg'),ex=$('.ly.ex'),re=$('.ly.re'),an=$('.ly.an'),dev=$('.ly.dev'),fb=$('.fb');
const rail=$$('.rail button'),says=$$('.pps>div'),segs=$$('.seg button'),watch=$('.watch');
let type='website',step=0,ctl=null,playing=false,t0=0,raf=0,timers=[],demo=0,touched=false;
const later=(fn,ms)=>{timers.push(setTimeout(fn,still?0:ms))};
const clearT=()=>{timers.forEach(clearTimeout);timers=[];clearTimeout(demo)};

function render(){
  const T=TYPES[type];
  eg.textContent=T.eg;
  ex.innerHTML=`<div class="brief"><div class="mcard"><p class="to">To · Faad Shahrukh</p><p class="tx"><span class="ghost" aria-hidden="true">${esc(T.brief)}</span><span class="typed"></span></p></div>
<div class="chp">${T.chips.map(([k,v])=>`<span class="chip"><b>${k}</b>${esc(v)}</span>`).join('')}</div></div>`;
  re.innerHTML=`<div class="nts">${T.notes.map(([k,v,r])=>`<div class="nt" style="--r:${r}"><b>${k}</b><p>${esc(v)}</p></div>`).join('')}</div>`;
  an.innerHTML=`<div class="flow"><div class="nodes">${T.flow.map((n,i)=>`${i?'<span class="arr" aria-hidden="true">→</span>':''}<span class="node" data-n="${i}">${esc(n)}</span>`).join('')}</div>
<p class="tag bad"><b>Problem</b>${esc(T.bad)}</p><p class="tag good"><b>Opportunity</b>${esc(T.good)}</p></div>`;
  const D=T.build();dev.innerHTML=D.html;ctl=D.init(dev);
  fb.innerHTML=`<b>Usability test · example task</b>${esc(T.fb)}`;
  dev.onclick=e=>{const b=e.target.closest('button,[data-card]');if(!b||root.dataset.mode!=='test')return;touched=true;stopDemo();ctl.tap(b)};
}
function stopDemo(){clearTimeout(demo);dev.querySelector('.pointer')?.classList.remove('on')}
function runDemo(n){
  if(still||touched)return;
  if(n&&n%ctl.tour.length===0)ctl.reset();
  demo=setTimeout(()=>{const b=ctl.tour[n%ctl.tour.length](),p=dev.querySelector('.pointer');if(!b||!p)return;
    const a=dev.getBoundingClientRect(),r=b.getBoundingClientRect();
    p.classList.add('on');p.style.transform=`translate(${r.left-a.left+r.width*.55}px,${r.top-a.top+r.height*.55}px)`;
    demo=setTimeout(()=>{ctl.tap(b);runDemo(n+1)},950)},n?1100:1200);
}
function enter(i){
  clearT();step=i;const mode=MODES[i];root.dataset.mode=mode;
  rail.forEach((b,j)=>{b.classList.toggle('done',j<i);j===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');b.style.setProperty('--p',j<i?1:0)});
  says.forEach((d,j)=>{d.classList.toggle('on',j===i);d.inert=j!==i});
  ex.classList.toggle('on',mode==='explore');re.classList.toggle('on',mode==='research');an.classList.toggle('on',mode==='analysis');
  dev.classList.toggle('on',['wire','design','test'].includes(mode));
  [ex,re,an].forEach(l=>l.inert=!l.classList.contains('on'));
  stopDemo();ctl.reset();const live=mode==='test';dev.inert=!live;ctl.inactive&&ctl.inactive(live);
  if(mode==='explore'){const typed=ex.querySelector('.typed'),txt=TYPES[type].brief;typed.textContent='';ex.querySelectorAll('.chip').forEach(c=>c.classList.remove('in'));
    if(still){typed.textContent=txt;ex.querySelectorAll('.chip').forEach(c=>c.classList.add('in'))}
    else{let n=0;const tick=()=>{typed.textContent=txt.slice(0,++n);if(n<txt.length)timers.push(setTimeout(tick,22));else ex.querySelectorAll('.chip').forEach((c,j)=>later(()=>c.classList.add('in'),300+j*350))};later(tick,250)}}
  if(mode==='research'){const ns=re.querySelectorAll('.nt');ns.forEach(n=>n.classList.remove('in'));ns.forEach((n,j)=>later(()=>n.classList.add('in'),200+j*700))}
  if(mode==='analysis'){const T=TYPES[type];an.querySelectorAll('.node').forEach(n=>n.classList.remove('pain'));an.querySelectorAll('.tag').forEach(t=>t.classList.remove('in'));
    later(()=>{an.querySelector(`.node[data-n="${T.pain}"]`).classList.add('pain');an.querySelector('.tag.bad').classList.add('in')},900);later(()=>an.querySelector('.tag.good').classList.add('in'),2600)}
  if(live){touched=false;runDemo(0)}
  t0=performance.now();
}
/* Watch: plays the steps in order; a step's bar fills while it plays */
function frame(now){
  raf=requestAnimationFrame(frame);if(!playing)return;
  const p=clamp((now-t0)/DUR[step]);rail[step].style.setProperty('--p',p);
  if(p>=1){if(step<MODES.length-1)enter(step+1);else setPlay(false,true)}
}
function setPlay(on,ended){
  playing=on&&!still;watch.setAttribute('aria-pressed',playing);
  watch.dataset.ended=ended?1:'';
  watch.innerHTML=playing?svg('M6 4h4v16H6zM14 4h4v16h-4z'):ended?svg('M12 5a7 7 0 1 1-6.6 4.7M5 4v5h5'):svg('M7 4l13 8-13 8z');
  watch.setAttribute('aria-label',playing?'Pause':ended?'Play the steps again':'Play the steps');watch.title=watch.getAttribute('aria-label');
  if(playing){t0=performance.now()-(parseFloat(rail[step].style.getPropertyValue('--p'))||0)*DUR[step]}
}
watch.onclick=()=>{if(playing)setPlay(false);else{if(step===MODES.length-1&&rail[step].style.getPropertyValue('--p')>=1||watch.dataset.ended)enter(0);setPlay(true)}};
rail.forEach((b,i)=>b.onclick=()=>{setPlay(false);enter(i)});
segs.forEach(b=>b.onclick=()=>{if(b.dataset.type===type)return;type=b.dataset.type;segs.forEach(s=>s.setAttribute('aria-pressed',s===b));render();enter(0);setPlay(true)});
root.addEventListener('keydown',e=>{if(!e.target.closest('.rail'))return;const k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!k)return;e.preventDefault();const n=clamp(step+k,0,5);setPlay(false);enter(n);rail[n].focus()});

render();enter(0);setPlay(false);requestAnimationFrame(frame);
/* start watching when the player comes into view; pause while it is off screen */
let auto=true;
const io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting&&e.intersectionRatio>=.35){if(auto&&!still){auto=false;enter(0);setPlay(true)}}else if(playing&&!e.isIntersecting){setPlay(false)}}},{threshold:[0,.35]});
io.observe(stg);
watch.addEventListener('click',()=>{auto=false});rail.forEach(b=>b.addEventListener('click',()=>{auto=false}));
})();
