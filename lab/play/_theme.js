/* shared by the Lab pieces: the site's colours, light or dark (from ?theme= or the system setting) */
(()=>{const q=new URLSearchParams(location.search).get('theme');
const dark=q?q==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
const T=dark?{bg:'#0b0d10',fg:'#e9eaec',muted:'#8a919c',line:'#23272e',accent:'#8fa8ff',bad:'#ff6b6b'}:{bg:'#f4f4f1',fg:'#32404f',muted:'#7a8594',line:'#e1e1dc',accent:'#0044ff',bad:'#e5484d'};
window.T=T;document.documentElement.style.background=T.bg;document.documentElement.style.color=T.fg;
window.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* inside the Lab's player, Escape closes it (key presses in a frame don't reach the page around it) */
if(window.parent!==window)addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage({lab:'close'},location.origin)});
window.store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('lab.'+k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem('lab.'+k,JSON.stringify(v))}catch(e){}}};})();
