/* "How I work": a sticky scroll timeline; one ERP mobile app grows from wireframe to a live prototype.
   Ported from version B. DRAFT: the week numbers and stage wording are placeholders until Faad confirms them;
   the app is an illustration drawn in code and its data is made up (labelled "Example data" on the page). */
(()=>{
const $=s=>document.querySelector(s);
if(!$('#how'))return;
const still=document.documentElement.classList.contains('still');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/* ---------- work process ---------- */
/* DRAFT: the week numbers and stage wording are placeholders until Faad confirms them.
   The ERP app is an illustration drawn in code; its data is made up and labelled as such. */
const PROCESS=[
 {w:'Week 0',n:'Brief',h:'Tell me what you need.',s:'One short message is enough to start.'},
 {w:'Week 1',n:'Structure',h:'Find where people get stuck.',s:'Research first, then flows and wireframes.'},
 {w:'Week 3',n:'Design',h:'Design on a system.',s:'Components that stay consistent as you grow.'},
 {w:'Week 6',n:'Prototype',h:'Try it as a prototype.',s:'Tap through it, iterate, keep what works.'}
];
const SAMPLE='Hi Faad, our ERP only works well on a desktop. Could you help us design a mobile app?';
const proc=$('#how'),tl=$('#tl'),heads=$('#heads'),viz=$('#viz'),app=$('#app'),typed=proc.querySelector('.typed');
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
 check:'M5 12.5l4.5 4.5L19 7.5'
};
const TABS=[['Approvals','approve'],['Home','home'],['Attendance','time']];
const hd=(a,b)=>`<div class="hd bl"><small>${a}</small><strong>${b}</strong></div>`;
const req=(t,d)=>`<div class="req bl"><p>${t}<small>${d}</small></p><button type="button" class="act" aria-pressed="false" aria-label="Approve ${t.toLowerCase()}">${svg(ICON.check)}</button></div>`;
const SCREENS=[
 hd('Waiting for you','Approvals')+req('Leave request','2 days · Operations')+req('Expense claim','Travel · Sales')+req('Purchase order','Supplies · Warehouse')+'<div class="line bl"><span>Approved items<small>Move to history</small></span><span>→</span></div>',
 hd('Good morning','Your workspace')+'<div class="hero-card bl"><span>Approvals<br>waiting</span><b id="count">3</b></div><div class="mods">'+[['Payroll','pay'],['Leave','leave'],['Attendance','time'],['Inventory','stock'],['Expenses','claim'],['Reports','report']].map(([l,k])=>`<div class="bl">${svg(ICON[k])}<span>${l}</span></div>`).join('')+'</div><div class="line bl"><span>Payslip ready<small>View this month</small></span><span>→</span></div>',
 hd('Today','Attendance')+'<div class="clock bl"><div class="dial"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17" pathLength="100"/></svg><b id="hrs">--:--</b></div><button type="button" class="punch" id="punch" aria-pressed="false">Check in</button></div><div class="week bl">'+[['M',70],['T',86],['W',62],['T',92],['F',48]].map(([d,h])=>`<span><i style="--b:${h}%"></i>${d}</span>`).join('')+'</div>'
];
app.innerHTML=SCREENS.map((body,i)=>`<div class="phn" data-i="${i}"><div class="scr"><div class="status"><i></i></div><div class="body">${body}</div><div class="tabs">${TABS.map(([l,k],j)=>`<button type="button" data-t="${j}"${i===j?' aria-current="page"':''}>${svg(ICON[k])}<span>${l}</span></button>`).join('')}</div></div></div>`).join('')
  +`<div class="toast" id="toast" role="status">${svg('M2 6.5 5 9l5-6',12)}<span></span></div><svg class="pointer" id="pointer" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 1l13 7-6 1.6L6 16z" fill="#fff" stroke="#07090c"/></svg>`;
const phones=[...app.querySelectorAll('.phn')],pointer=$('#pointer'),toast=$('#toast'),punch=$('#punch'),acts=[...app.querySelectorAll('.act')];
let cur3=1,toastT=0,live=false;
function notify(t){clearTimeout(toastT);toast.lastElementChild.textContent=t;toast.classList.add('on');toastT=setTimeout(()=>toast.classList.remove('on'),1900)}
/* weeks 1 and 3 show all three screens; in week 6 the chosen one comes to the front */
function show3(n){cur3=n;phones.forEach((ph,i)=>{let d=i-n;if(d>1)d-=3;if(d<-1)d+=3;ph.dataset.p=d;ph.inert=!(live&&i===n)})}
function sync(){$('#count').textContent=acts.filter(b=>b.getAttribute('aria-pressed')==='false').length}
function approve(b,on=true){b.setAttribute('aria-pressed',on);sync()}
function checkIn(on){punch.setAttribute('aria-pressed',on);punch.textContent=on?'Checked in':'Check in';$('#hrs').textContent=on?'09:02':'--:--';app.querySelector('.dial .v').style.setProperty('--v',on?72:0)}
function resetApp(){acts.forEach(b=>approve(b,false));checkIn(false);clearTimeout(toastT);toast.classList.remove('on')}
function tap(b){
  if(b.dataset.t!==undefined)show3(+b.dataset.t);
  else if(b.classList.contains('act')){const on=b.getAttribute('aria-pressed')==='false';approve(b,on);if(on)notify('Approved')}
  else{const on=punch.getAttribute('aria-pressed')==='false';checkIn(on);if(on)notify('Checked in')}
}
tl.innerHTML='<i aria-hidden="true"></i>'+PROCESS.map((p,i)=>`<li><button type="button" data-i="${i}"><span class="mono">${p.w}</span>${p.n}</button></li>`).join('');
heads.innerHTML=PROCESS.map(p=>`<div class="stage"><p class="wk mono">${p.w} · ${p.n}</p><h3>${p.h}<span>${p.s}</span></h3></div>`).join('');
const stageEls=[...heads.children],nodes=[...tl.querySelectorAll('button')],line=tl.querySelector('i');
proc.querySelector('.ghost').textContent=SAMPLE;
let step=-2,typer=0,demo=0,touched=false;
function type(){clearInterval(typer);if(still){typed.textContent=SAMPLE;return}let n=0;typed.textContent='';typer=setInterval(()=>{typed.textContent=SAMPLE.slice(0,++n);if(n>=SAMPLE.length)clearInterval(typer)},28)}
/* week 6: a pointer taps through the prototype until the visitor takes over */
function stopDemo(){clearTimeout(demo);pointer.classList.remove('on')}
const TOUR=[()=>phones[cur3].querySelector('[data-t="0"]'),()=>acts[0],()=>phones[cur3].querySelector('[data-t="2"]'),()=>punch,()=>phones[cur3].querySelector('[data-t="1"]')];
function runDemo(n){
  if(still||touched)return;
  if(n&&n%TOUR.length===0)resetApp();
  demo=setTimeout(()=>{const b=TOUR[n%TOUR.length](),a=app.getBoundingClientRect(),r=b.getBoundingClientRect();
    pointer.classList.add('on');pointer.style.transform=`translate(${r.left-a.left+r.width*.55}px,${r.top-a.top+r.height*.55}px)`;
    demo=setTimeout(()=>{tap(b);runDemo(n+1)},950)},n?1200:1700);
}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&live){touched=true;stopDemo();tap(b)}});
function process(){
  if(still)return;
  const r=proc.getBoundingClientRect(),at=clamp(-r.top/(r.height-innerHeight||1))*PROCESS.length;
  line.style.transform=`scaleX(${clamp((at-.15)/(PROCESS.length-1))})`;
  /* the first stage waits until the section arrives, so its message types in view */
  const i=r.top>innerHeight*.5?-1:Math.min(PROCESS.length-1,Math.floor(at));
  if(i===step)return;step=i;
  const k=Math.max(0,i);
  stageEls.forEach((e,j)=>{e.classList.toggle('on',j===k);e.inert=j!==k});
  nodes.forEach((b,j)=>{b.classList.toggle('done',j<=i);j===k?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});
  viz.dataset.step=k;$('#eg').classList.toggle('on',k>1);proc.querySelector('.msg-card').inert=k!==0;app.inert=k!==3;
  stopDemo();resetApp();live=k===3;show3(1);if(live){touched=false;runDemo(0)}
  if(i===0)type();
}
show3(1);
if(still){type();viz.dataset.step=3;live=true;show3(1)}
tl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const top=proc.getBoundingClientRect().top+scrollY;scrollTo({top:top+(+b.dataset.i+.4)/PROCESS.length*(proc.offsetHeight-innerHeight),behavior:'smooth'})});
addEventListener('scroll',process,{passive:true});addEventListener('resize',process);process();
addEventListener('themechange',()=>{step=-2;process()});
})();
