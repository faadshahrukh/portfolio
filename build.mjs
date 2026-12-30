#!/usr/bin/env node
/* Version E page generator. No dependencies.
   Usage: node build.mjs [--base=/] [--img=/img/] [--site=https://example.com]
   Reads _src/*, writes real HTML pages next to this file (index.html, work/<slug>/, blog/<slug>/ …),
   plus assets/data.js, sitemap.xml, rss.xml and robots.txt. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const BASE = arg('base', '/'), IMG = arg('img', '/img/'), SITEURL = arg('site', '').replace(/\/$/, '');
const SRC = path.join(DIR, '_src');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const projects = JSON.parse(read('projects.json'));
const play = JSON.parse(read('playground.json'));
const cfg = JSON.parse(read('config.json'));
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* image URLs carry a short hash of the file, so a replaced image (same name) shows straight away instead of an old cached copy */
const IMGV = new Map();
const imgv = rel => { if (!IMGV.has(rel)) { let v = ''; try { v = createHash('md5').update(fs.readFileSync(path.join(DIR, 'img', rel))).digest('hex').slice(0, 8); } catch (e) {} IMGV.set(rel, v); } return IMGV.get(rel); };
const img = p => { const rel = String(p).replace(/^img\//, ''); if (/^(https?:)?\/\//.test(rel)) return rel; const v = imgv(rel.split('?')[0]); return IMG + rel + (v && !rel.includes('?') ? `?v=${v}` : ''); };
const url = id => !id ? BASE : id.startsWith('#') ? BASE + id : `${BASE}${id}/`;
const pad2 = n => String(n).padStart(2, '0');
const N = projects.length;
projects.forEach(p => { p.url = `${BASE}work/${p.slug}/`; });

/* ---------- tiny Markdown (headings, paragraphs, lists, quotes, code, links, images, emphasis) ---------- */
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${/^img\//.test(src) ? img(src) : src}" alt="${alt}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
}
function md(src) {
  const lines = src.replace(/\r/g, '').split('\n'); let out = [], i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) { const buf = []; i++; while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]); i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const fg = l.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/); if (fg) { const src = /^img\//.test(fg[2]) ? img(fg[2]) : fg[2]; out.push(`<figure><img src="${esc(src)}" alt="${esc(fg[1])}" loading="lazy">${fg[3] ? `<figcaption>${inline(fg[3])}</figcaption>` : ''}</figure>`); i++; continue; }
    if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)/); if (h) { const n = Math.min(4, h[1].length + 1); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote><p>${inline(buf.join(' '))}</p></blockquote>`); continue; }
    if (/^\s*[-*]\s+/.test(l)) { const buf = []; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) buf.push(`<li>${inline(lines[i++].replace(/^\s*[-*]\s+/, ''))}</li>`); out.push(`<ul>${buf.join('')}</ul>`); continue; }
    if (/^\s*\d+\.\s+/.test(l)) { const buf = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) buf.push(`<li>${inline(lines[i++].replace(/^\s*\d+\.\s+/, ''))}</li>`); out.push(`<ol>${buf.join('')}</ol>`); continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#|>|```|\s*[-*]\s|\s*\d+\.\s|!\[|---+\s*$)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}
function frontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/); const meta = {};
  if (m) for (const line of m[1].split('\n')) { const k = line.match(/^(\w+):\s*(.*)$/); if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, ''); }
  return { meta, body: m ? src.slice(m[0].length) : src };
}
const postsDir = path.join(SRC, 'posts');
const posts = (fs.existsSync(postsDir) ? fs.readdirSync(postsDir) : [])
  .filter(f => f.endsWith('.md') && !f.startsWith('_'))
  .map(f => { const { meta, body } = frontMatter(fs.readFileSync(path.join(postsDir, f), 'utf8')); const slug = f.replace(/\.md$/, ''); return { slug, ...meta, html: md(body), mins: Math.max(1, Math.round(body.split(/\s+/).length / 220)), url: `${BASE}blog/${slug}/` }; })
  .filter(p => p.title && p.draft !== 'true')
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

/* ---------- shared layout ---------- */
const PAGES = [
  ['home', 'Home', ''], ['process', 'Process', 'process'], ['lab', 'Lab', 'lab'],
  ['notes', 'Notes', 'notes'], ['blog', 'Blog', 'blog'], ['about', 'About', 'about'], ['contact', 'Contact', 'contact'],
];
const EXTRA = [['resume', 'Resume', 'resume'], ['now', 'Now', 'now']];
const ICON = {
  ask: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l6-5-6-5"/><path class="caret" d="M12 19h8"/></g></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  arrow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  wa: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg>',
  play: '<svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>',
};
const SOCIAL = [
  ['LinkedIn', 'https://www.linkedin.com/in/faadshahrukh/'], ['Behance', 'http://behance.net/faadshahrukh'],
  ['Dribbble', 'https://dribbble.com/faadshahrukh'], ['Instagram', 'https://www.instagram.com/theluciifer/'],
];
/* cache-busting: every asset link carries a hash of the sources, so a deploy is never mixed with cached files */
const V = (await import('node:crypto')).createHash('md5').update(['assets/site.css', 'assets/pages.css', 'assets/site.js', 'assets/portrait.js', 'assets/howiwork.js', '_src/config.json', '_src/projects.json', '_src/playground.json'].map(f => fs.existsSync(path.join(DIR, f)) ? fs.readFileSync(path.join(DIR, f)) : '').join('|')).digest('hex').slice(0, 8);
const WA = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent('Hi Faad, I saw your portfolio and wanted to get in touch.')}` : '';
const WA_SHOW = cfg.whatsapp ? '+' + cfg.whatsapp.replace(/^(\d{3})(\d{4})(\d{3})(\d+)$/, '$1 $2 $3 $4') : '';
const waBtn = (cls = 'btn ghost') => WA ? `<a class="${cls} wa" href="${WA}" target="_blank" rel="noopener">${ICON.wa}WhatsApp</a>` : '';
const RESUME_PDF = BASE + 'assets/Faad_Shahrukh_Resume.pdf';

function layout({ page, title, desc, path: p, body, og, head = '', scripts = '', bodyClass = '' }) {
  const current = page === 'case' ? 'work' : page === 'post' ? 'blog' : page;
  const curLabel = ([...PAGES, ...EXTRA].find(x => x[0] === current) || ['', 'Menu'])[1];
  const full = SITEURL ? SITEURL + p : p;
  const ogImg = og ? (SITEURL ? SITEURL + og : og) : (SITEURL ? SITEURL + IMG + 'portrait.jpg' : IMG + 'portrait.jpg');
  const dock = PAGES.map(([id, label, u]) => `<a href="${url(u)}"${id === 'contact' ? ' class="cta' + (current === id ? ' on' : '') + '"' : current === id ? ' class="on" aria-current="page"' : ''} data-cmd="/${id}">${label}</a>`).join('');
  const sheet = [...PAGES, ...EXTRA].map(([id, label, u]) => `<a href="${url(u)}"${current === id ? ' class="on" aria-current="page"' : ''} data-cmd="/${id}"><span>${label}</span></a>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(full)}">
<meta property="og:type" content="${page === 'case' || page === 'post' ? 'article' : 'website'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(full)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f4f4f1" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#07090c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${BASE}assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="Faad Shahrukh · Blog" href="${BASE}rss.xml">
<script>
(()=>{const r=document.documentElement;let m='system';try{m=localStorage.getItem('theme')||'system'}catch(e){}
r.dataset.theme=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
/* device tiers: full (new devices), lite (low memory or few cores: a lighter portrait), off (browsers too old
   for the scripts: a static page). Reduced motion ("calm") keeps the loader and portrait, with fades instead of motion. */
let old=false;try{new Function('a','return a?.b??1')}catch(e){old=true}
if(!('IntersectionObserver' in window)||!window.CSS||!CSS.supports('display','grid')||!window.requestAnimationFrame)old=true;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(calm)r.classList.add('calm');
const still=old||/[?&]still/.test(location.search);if(still)r.classList.add('still');
const mem=navigator.deviceMemory||8,cpu=navigator.hardwareConcurrency||8;
r.dataset.fx=old?'off':/[?&]lite/.test(location.search)||mem<=2||cpu<=2?'lite':'full';
let nt='navigate';try{nt=(performance.getEntriesByType('navigation')[0]||{}).type||nt}catch(e){}
let inside=false;try{const a=JSON.parse(sessionStorage.getItem('arrive')||'null');inside=!!a&&Date.now()-a.t<8000}catch(e){}
if(inside&&nt!=='reload'&&nt!=='back_forward'&&!still)r.classList.add('arriving');
/* the terminal runs on every fresh load and every reload; page changes inside the site and back/forward skip it */
window.__bootPending=!still&&!/[?&]noboot/.test(location.search)&&(nt==='reload'||(nt!=='back_forward'&&!inside));if(!window.__bootPending)r.classList.add('noboot');
/* safety net: if the scripts never start the loader, never leave a blank terminal over the page */
if(window.__bootPending)setTimeout(()=>{if(!window.__bootStarted){r.classList.add('noboot');window.__bootPending=false}},6000)})();
for(const ev of ['pagereveal','pageswap'])addEventListener(ev,e=>{const v=e.viewTransition;if(v)for(const k of ['ready','finished','updateCallbackDone'])v[k]&&v[k].catch(()=>{})});
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500&family=Geist+Mono:wght@400;700&family=Libre+Baskerville:ital,wght@0,400;1,400&display=swap" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500&family=Geist+Mono:wght@400;700&family=Libre+Baskerville:ital,wght@0,400;1,400&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="${BASE}assets/site.css?v=${V}">
<link rel="stylesheet" href="${BASE}assets/pages.css?v=${V}">
${featured.map(p => `<link rel="preload" as="image" href="${img(p.thumb?.src || p.imgs[0])}">`).join('')}
${page === 'home' ? `<link rel="preload" as="image" href="${img('portrait.jpg')}" fetchpriority="high"><link rel="preload" as="image" href="${img('portrait-mask.png')}">` : ''}
${head}</head>
<body data-page="${page}"${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<div id="boot" role="dialog" aria-modal="true" aria-label="Loading the portfolio"><div class="term"><div class="tb"><i></i><i></i><i></i><span>faad — zsh</span></div><div class="tx"></div></div><button type="button" class="skipb">Skip ↵</button></div>
<header class="top">
  <a class="mono" href="${BASE}" data-cmd="/home">Faad Shahrukh</a>
  <span class="mono">${cfg.status ? `<span class="st"><i></i>${esc(cfg.status)}</span> · ` : ''}Dhaka <span data-clock></span></span>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p class="mono">Contact</p>
  <button type="button" class="mail" data-note aria-haspopup="dialog">drop a mail.</button>
  <p class="nsub">Or write to <a href="mailto:${cfg.email}">${cfg.email}</a></p>
  <nav aria-label="Elsewhere">
    <a href="${url('resume')}" data-cmd="/resume">Resume</a><a href="${url('now')}" data-cmd="/now">Now</a>
    ${WA ? `<a href="${WA}" target="_blank" rel="noopener">WhatsApp ↗</a>` : ''}${SOCIAL.map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${l} ↗</a>`).join('')}
    <a href="${BASE}rss.xml">RSS</a>
  </nav>
</footer>
<dialog class="note" id="note" aria-labelledby="note-h">
  <form method="dialog" class="nf" id="noteForm" novalidate>
    <div class="nh"><div><p class="mono">Drop a mail</p><h2 id="note-h">What can I help with?</h2></div><button type="button" class="nx" data-close aria-label="Close">✕</button></div>
    <fieldset class="topics"><legend>It's about</legend>${['A new project', 'Product design', 'Design system', 'Freelance or contract', 'Just saying hi'].map((t, i) => `<label><input type="radio" name="topic" value="${t}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</fieldset>
    <div class="two"><label class="fld"><span>Your name</span><input name="name" autocomplete="name" required placeholder="Jane Doe"></label>
    <label class="fld"><span>Email or WhatsApp</span><input name="reach" autocomplete="email" required placeholder="you@company.com"></label></div>
    <label class="fld"><span>Short details</span><textarea name="details" rows="4" required maxlength="1200" placeholder="A line or two on the product, the problem and your timing."></textarea></label>
    <p class="nerr" role="alert" hidden>Add your name, how to reach you and a few words of detail.</p>
    <div class="nfoot"><span class="mono">Drop opens your email app with this filled in</span><div class="nb">${WA ? '<button type="button" class="btn ghost wa" data-wa>' + ICON.wa + 'WhatsApp</button>' : ''}<button class="btn" value="drop">Drop ${ICON.arrow}</button></div></div>
  </form>
</dialog>
${WA ? `<a class="wafab" href="${WA}" target="_blank" rel="noopener" aria-label="Chat with Faad on WhatsApp" title="WhatsApp ${WA_SHOW}">${ICON.wa}</a>` : ''}

<div class="bar">
<nav class="dock" aria-label="Sections">
  ${dock}
  <button type="button" class="tool" data-theme-toggle aria-label="Switch theme">${ICON.sun}</button>
  <button type="button" class="menu" id="menuBtn" aria-expanded="false" aria-controls="sheet"><span>${esc(curLabel)}</span>${ICON.menu}</button>
  <button type="button" class="burger" id="navBtn" aria-label="Close and show navigation">${ICON.menu}</button>
</nav>
<div class="composer glass">
  <button type="button" id="askBtn" aria-controls="ask" aria-expanded="false">${ICON.ask}<span>Ask Faad</span><span class="k">⌘K</span></button>
  <form id="form" inert><span class="ps" aria-hidden="true">&gt;</span><input id="q" aria-label="Ask Faad a question, or type a command starting with /" placeholder="Ask anything, or type /help" data-short="Ask, or type /help" autocomplete="off" spellcheck="false"><button aria-label="Send">↑</button></form>
</div>
</div>
<nav id="sheet" aria-label="All pages">
  ${sheet}
  <div class="row"><span class="mono">Dhaka <span data-clock></span>${cfg.status ? ' · ' + esc(cfg.status) : ''}</span><button type="button" data-theme-toggle>Theme</button></div>
</nav>
<aside id="ask" aria-label="Ask Faad and terminal" inert>
  <header><span>Ask Faad</span><span><button type="button" id="reset" aria-label="Reset">↺</button><button type="button" id="close" aria-label="Close">✕</button></span></header>
  <div class="thread" id="thread" aria-live="polite"><div class="inner" id="inner">
    <p class="hello">Hey, ask away.</p>
    <p class="hint">Plain text asks Faad. Start with / for commands: /help, /ls projects, /open trademind.</p>
    <div class="sugs" id="sugs">
      <button type="button">What does your design process look like?</button>
      <button type="button">Tell me about TradeMind</button>
      <button type="button" class="c" data-cmd="/ls projects">/ls projects</button>
      <button type="button" class="c" data-cmd="/help">/help</button>
    </div>
  </div></div>
</aside>
<div id="strip" aria-live="polite"><div class="term"><div class="tx"></div></div></div>
<div id="nav" aria-hidden="true"><div class="term"><div class="tb"><i></i><i></i><i></i><span>faad — zsh</span></div><div class="tx"></div></div></div>
<div id="box" role="dialog" aria-modal="true" aria-label="Media viewer"><div class="bt"><span class="mono n0"></span><button type="button" class="x">Close ✕</button></div><div class="st"><div class="md"></div><button type="button" class="nv p" aria-label="Previous">←</button><button type="button" class="nv n" aria-label="Next">→</button></div><div class="cp"><span class="cap"></span><span class="lk"></span></div></div>
<div id="cur" aria-hidden="true"><i></i></div>
<script src="${BASE}assets/data.js?v=${V}"></script>
${scripts}<script src="${BASE}assets/site.js?v=${V}"></script>
</body>
</html>
`;
}

/* ---------- pieces ---------- */
const head = (cmd, h1, lead) => `<div class="ph"><p class="prompt-line"><b>$</b> ${esc(cmd)}</p><h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;
const tile = (p, { feat = false } = {}) => {
  const t = p.thumb || {}, crop = p.crop;
  const style = [t.bg ? `background:${t.bg}` : ''].filter(Boolean).join(';');
  const imStyle = crop ? ` style="object-fit:cover;object-position:${crop.op};transform-origin:${crop.op};scale:${crop.oz}"` : '';
  return `<a class="tile" href="${p.url}" data-cmd="/work/${p.slug}" data-view="Open" data-tags="${p.tags.join(' ')}"${feat ? ' data-feat hidden' : ''}>
  <span class="lb"><span>${esc(p.name)}</span><span>${esc(p.cat)}</span></span>
  <span class="im${t.fill ? ' fill' : ''}"${style ? ` style="${style}"` : ''}><img src="${img(t.src || p.imgs[0])}" alt="${esc(t.alt || p.name)}" loading="lazy"${imStyle}></span>
  <span class="rl"><span>${pad2(p.n)} · ${esc(p.role || p.scope)}</span>${p.result ? `<b>${esc(p.result)}</b>` : ''}</span>
</a>`;
};
const facts = p => [['Year', p.year], ['Context', p.ctx], ['Scope', p.scope]].filter(x => x[1] && x[1] !== '—').map(([k, v]) => `<span class="mono">${k}<b>${esc(v)}</b></span>`).join('');
const nice = d => { const t = new Date(d + 'T00:00:00Z'); return isNaN(t) ? d : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
const HOME_IMG = { TradeMind: 'img/p/trademind-2.jpg', WeAreSMS: 'img/p/wearesms-1.jpg', 'DokPro AI': 'img/dokpro.jpg' };
const featured = projects.filter(p => p.featured);

/* ---------- pages ---------- */
const pages = [];
const add = (rel, html) => pages.push([rel, html]);

/* Work */
const tagsOf = list => [['all', 'All', list.length], ['mobile', 'Mobile apps'], ['product', 'Product & SaaS'], ['brand', 'Brand & web']].map(([f, l, n]) => [f, l, n ?? list.filter(p => p.tags.includes(f)).length]);
const tags = tagsOf(projects);
/* Work: one row per project; hovering a row shows its image beside the pointer (#peek) */
const workList = (list = projects, flags = false) => `<div class="filt${flags ? ' flags' : ''}" data-filter="#rows" role="group" aria-label="Filter projects">${tagsOf(list).map(([f, l, n], i) => `<button type="button" data-f="${f}" aria-pressed="${!i}"${flags ? ` aria-label="${l}"` : ''}>${flags ? `--${f}` : l}<sup>${n}</sup></button>`).join('')}<span class="mono cnt" data-all="${list.length} projects">${list.length} projects</span></div>
<ul class="rows" id="rows">${list.map((p, i) => { const im = img(p.thumb?.src || p.imgs[0]); return `<li data-tags="${p.tags.join(' ')}" style="--i:${i}"><a href="${p.url}" data-cmd="/work/${p.slug}" data-view="Open" data-img="${im}"><img src="${im}" alt="" loading="lazy"><span class="mono no">${pad2(i + 1)}</span><span class="n">${esc(p.name)}</span><span class="mono cat">${esc(p.cat)}</span><span class="mono yr">${esc(p.year || '')}</span></a></li>`; }).join('\n')}</ul>
<div id="peek" aria-hidden="true"><img alt=""></div>`;


/* Home */
/* the Work page now lives on the home page; old /work/ links are sent there */
add('work/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Work · Faad Shahrukh</title><meta name="robots" content="noindex"><link rel="canonical" href="${BASE}#work"><meta http-equiv="refresh" content="0; url=${BASE}#work"><script>location.replace(${JSON.stringify(BASE + '#work')})</script></head><body><a href="${BASE}#work">See the work</a></body></html>`);
add('index.html', layout({
  page: 'home', bodyClass: 'home', path: BASE, title: 'Faad Shahrukh · Product Designer',
  desc: 'Faad Shahrukh designs products that cut friction and scale. Senior Product Designer at IRINFOSYS, Dhaka. 7+ years across fintech, telecom messaging, mobility, HealthTech and government.',
  head: '', scripts: `<script src="${BASE}assets/portrait.js?v=${V}" defer></script>\n`,
  body: `<canvas id="field" aria-hidden="true"></canvas>
<section class="hero" id="top">
  <div id="slot" role="img" aria-label="Portrait of Faad Shahrukh drawn in binary digits"></div>
  <h1>Faad Shahrukh designs products that <em>cut friction and scale.</em></h1>
  <p class="mono">Senior Product Designer @ IRINFOSYS · Scroll</p>
</section>
<section class="say" id="say"><div class="stick">
  <p class="big">7+ years designing apps, web platforms and in-store tools across fintech, messaging, mobility, health and government.</p>
  <p class="big">Tokenised design systems, built to keep products consistent as they grow.</p>
</div></section>
${(() => { const f = featured[0] || projects[0], rest = projects.filter(p => p !== f), im = img(HOME_IMG[f.key] || f.imgs[0]);
  const meta = [['year', f.year], ['client', (f.ctx || '').replace(/^Client:\s*/, '')], ['scope', f.scope], ['type', f.cat]].filter(x => x[1] && x[1] !== '—');
  return `<section class="hfeat sreveal" id="featured" aria-labelledby="hf-h">
  <p class="mono">Featured project</p>
  <a class="fimg" href="${f.url}" data-cmd="/work/${f.slug}" data-view="Open" tabindex="-1" aria-hidden="true"><img src="${im}" alt=""></a>
  <div class="fmeta">
    <div class="tname"><h2 id="hf-h">${esc(f.name)}</h2><p>${esc(f.desc)}</p></div>
    <ul class="ttags mono">${meta.map(([k, v]) => `<li><span>${k}</span> <b>${esc(v)}</b></li>`).join('')}</ul>
    <a class="btn" href="${f.url}" data-cmd="/work/${f.slug}">Read case study ${ICON.arrow}</a>
  </div>
</section>
<div class="afterfeat"><section class="hworks sreveal" id="work" aria-labelledby="hw-h">
  <div class="wh"><div><p class="mono">More work</p><h2 id="hw-h">Other projects</h2></div></div>
  ${workList(rest)}
</section>`; })()}
${posts.length ? `<section class="writing sreveal" aria-labelledby="wr-h">
  <div class="wh"><div><p class="mono">Writing</p><h2 id="wr-h">My thoughts, written down</h2></div><a class="btn ghost" href="${url('blog')}" data-cmd="/blog">All posts ${ICON.arrow}</a></div>
  <ul class="posts">${posts.slice(0, 5).map(p => `<li><a href="${p.url}" data-cmd="/blog/${p.slug}"><time datetime="${esc(p.date)}">${esc(nice(p.date))}<br>${p.mins} min read</time><div><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}</div>${p.cover ? `<img src="${img(p.cover)}" alt="" loading="lazy">` : '<span></span>'}</a></li>`).join('')}</ul>
</section>` : ''}
<section class="more one sreveal">
  <a href="${url('process')}" data-cmd="/process" class="reveal"><span class="mono">How I work</span><h3>Explore, research, analyse, ideate, design, test.</h3><p>Watch the six steps play out on a website, a web app or a mobile app.</p><span class="go">/process →</span></a>
</section></div>`
}));

/* Case studies */
projects.forEach((p, i) => {
  const c = p.caseStudy || {}, next = projects[(i + 1) % N];
  let n = 0; const sec = (label, body) => `<section class="blk sreveal"><p class="mono lab"><b>${pad2(++n)}</b>${label}</p><div class="body">${body}</div></section>`;
  const items = arr => `<ul class="items">${arr.map((x, j) => `<li><i>${pad2(j + 1)}</i><div><b>${esc(x.t)}</b>${x.d ? `<span>${esc(x.d)}</span>` : ''}</div></li>`).join('')}</ul>`;
  const fig = (src, j) => `<figure class="fig" data-fig="${img(src)}" data-title="${esc(p.name)} · Fig. ${pad2(j + 1)}" data-view="Enlarge" tabindex="0" role="button" aria-label="Enlarge image ${j + 1}"><img src="${img(src)}" alt="${esc(p.name)}, image ${j + 1}" loading="${j ? 'lazy' : 'eager'}"><figcaption><span>Fig. ${pad2(j + 1)}</span><span>${esc(p.name)}</span></figcaption></figure>`;
  const meta = [c.client || /^Client:/.test(p.ctx) ? ['Client', c.client || p.ctx.replace(/^Client:\s*/, '')] : ['Context', p.ctx], ['Year', p.year], ['Platform', c.platform || p.cat], ['Scope', p.scope], c.role ? ['Role', c.role] : null].filter(x => x && x[1] && x[1] !== '—');
  let body = `<article class="page case">
<div class="cbar mono"><a href="${url('#work')}" data-cmd="/work">← All work</a><span><b>${pad2(p.n)}</b> / ${pad2(N)} · ${esc(p.cat)}</span></div>
<p class="prompt-line"><b>$</b> open /work/${esc(p.slug)}</p>
<h1>${esc(p.name)}</h1>
<p class="lead">${esc(c.lead || p.desc)}</p>
<div class="meta">${meta.map(([k, v]) => `<div><p class="mono">${k}</p><p>${esc(v)}</p></div>`).join('')}</div>
${p.imgs[0] ? `<div class="sreveal">${fig(p.imgs[0], 0)}</div>` : ''}`;
  body += sec('Overview', (c.overview || [p.desc]).map(x => `<p>${esc(x)}</p>`).join(''));
  if (c.role) body += sec('My role', `<p>${esc(c.role)}</p>`);
  if (c.challenge) body += sec('The challenge', items(c.challenge));
  if (c.built) body += sec('What I designed', items(c.built));
  if (c.approach) body += sec('Approach', c.approach.length === 1 ? `<p class="quote">${esc(c.approach[0])}</p>` : items(c.approach.map(t => ({ t }))));
  if (p.imgs.length > 1) {
    const rest = p.imgs.slice(1); let html = '', j = 0, full = false;
    while (j < rest.length) { if (full || j === rest.length - 1) { html += fig(rest[j], j + 1); j++; } else { html += `<div class="pair">${fig(rest[j], j + 1)}${fig(rest[j + 1], j + 2)}</div>`; j += 2; } full = !full; }
    body += `<section class="figs"><p class="mono">${pad2(++n)} · Design · ${rest.length} image${rest.length > 1 ? 's' : ''}</p><div style="margin-top:18px">${html}</div></section>`;
  }
  if (c.outcome) body += sec('Outcome', items(c.outcome.map(o => ({ t: o.n, d: o.l }))));
  if (c.learnings) body += sec('What I learned', c.learnings.map(x => `<p>${esc(x)}</p>`).join(''));
  if (c.links) body += `<div class="links">${c.links.map(l => `<a href="${esc(l.h)}" target="_blank" rel="noopener">${esc(l.l)} ↗</a>`).join('')}</div>`;
  body += `<a class="next" href="${next.url}" data-cmd="/work/${next.slug}"><span><small>Next project · ${pad2(next.n)}</small><strong>${esc(next.name)} →</strong></span><span class="tn"><img src="${img(next.imgs[0] || next.thumb?.src)}" alt="" loading="lazy"></span></a>
</article>`;
  add(`work/${p.slug}/index.html`, layout({ page: 'case', path: p.url, title: `${p.name} · Faad Shahrukh`, desc: c.lead || p.desc, og: img(p.imgs[0] || p.thumb?.src), body }));
});

/* image width/height ratio, read from the file header (JPEG, PNG, GIF, WebP) */
function imgAR(p) {
  try {
    const b = fs.readFileSync(path.join(DIR, String(p || '').replace(/^\//, '')));
    if (b[0] === 0x89 && b[1] === 0x50) return b.readUInt32BE(16) / b.readUInt32BE(20);
    if (b[0] === 0x47 && b[1] === 0x49) return b.readUInt16LE(6) / b.readUInt16LE(8);
    if (b.toString('ascii', 8, 12) === 'WEBP') { const t = b.toString('ascii', 12, 16);
      if (t === 'VP8 ') return (b.readUInt16LE(26) & 0x3fff) / (b.readUInt16LE(28) & 0x3fff);
      if (t === 'VP8L') { const n = b.readUInt32LE(21); return ((n & 0x3fff) + 1) / (((n >> 14) & 0x3fff) + 1); }
      if (t === 'VP8X') return (b.readUIntLE(24, 3) + 1) / (b.readUIntLE(27, 3) + 1); }
    if (b[0] === 0xff && b[1] === 0xd8) { let i = 2;
      while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1], L = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5);
        i += 2 + L; } }
  } catch {}
  return 0;
}

/* Lab (formerly Playground) */
const isMotion = it => it.k !== 'img';
add('playground/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Lab · Faad Shahrukh</title><meta name="robots" content="noindex"><link rel="canonical" href="${url('lab')}"><meta http-equiv="refresh" content="0; url=${url('lab')}"><script>location.replace(${JSON.stringify(url('lab'))})</script></head><body><a href="${url('lab')}">The Lab has moved here</a></body></html>`);
const plays = play.filter(it => it.k === 'play'), media = play.filter(it => it.k !== 'play');
const labTag = it => it.k === 'play' ? (/game/i.test(it.tag || '') ? 'game' : 'exp') : isMotion(it) ? 'motion' : 'still';
const labSrc = s => /^(https?:)?\/\//.test(s) ? s : BASE + String(s).replace(/^\//, '');
add('lab/index.html', layout({
  page: 'lab', path: url('lab'), title: 'Lab · Faad Shahrukh',
  desc: 'Small games, experiments and UI studies by Faad Shahrukh. Play them right on the page.',
  body: `<div class="page lab">
${head('ls ./lab', 'Lab', 'Small games, experiments and UI studies. Things I make to try an idea out. Most of them you can play right here.')}
<div class="filt" data-filter="#labwrap" role="group" aria-label="Filter the lab">${[['all', 'All', play.length], ['game', 'Games'], ['exp', 'Experiments'], ['motion', 'Motion'], ['still', 'Stills']].map(([f, l, c]) => [f, l, c ?? play.filter(it => labTag(it) === f).length]).filter(([f, , c]) => f === 'all' || c).map(([f, l, c], i) => `<button type="button" data-f="${f}" aria-pressed="${!i}">${l}<sup>${c}</sup></button>`).join('')}<span class="mono cnt" data-all="${play.length} items">${play.length} items</span></div>
<div id="labwrap">
${plays.length ? `<section class="lsec" aria-labelledby="lp-h"><h2 class="lh" id="lp-h"><span class="mono">Play</span> Games &amp; experiments</h2>
<div class="shelf">${plays.map(it => `<article class="lcard sreveal" data-tags="${labTag(it)}">
  <button type="button" class="lcov" data-play="${esc(labSrc(it.src))}" data-title="${esc(it.t)}" data-tag="${esc(it.tag || 'Experiment')}" data-view="Play" aria-label="Play ${esc(it.t)}">
    <img src="${img(it.poster)}" alt="" loading="lazy"><span class="ltag mono">${esc(it.tag || 'Experiment')}</span><span class="lplay">${ICON.play} Play</span>
  </button>
  <div class="ltxt"><h3>${esc(it.t)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}</div>
</article>`).join('\n')}</div></section>` : ''}
${media.length ? `<section class="lsec" aria-labelledby="ls-h"><h2 class="lh" id="ls-h"><span class="mono">Look</span> UI studies &amp; motion</h2>
<div class="lgal" id="pgal">${media.map((it, j) => {
    const item = it.k === 'img' ? { k: 'img', src: img(it.src), t: it.t } : it.k === 'video' ? { k: 'video', src: img(it.src), t: it.t } : { k: 'vimeo', id: it.id, hash: it.hash, t: it.t };
    const m = it.k === 'video' ? `<video src="${img(it.src)}"${it.poster ? ` poster="${img(it.poster)}"` : ''} muted loop playsinline preload="metadata"></video>` : `<img src="${img(it.k === 'img' ? it.src : it.poster)}" alt="" loading="lazy">`;
    const ar = imgAR(it.k === 'img' ? it.src : it.poster) || 1.6;
    const [proj, what] = String(it.t).includes(' — ') ? it.t.split(' — ') : ['', it.t];
    return `<figure class="gi sreveal" role="button" tabindex="0" style="--ar:${ar.toFixed(4)}" data-ar="${ar.toFixed(4)}" data-view="${isMotion(it) ? 'Play' : 'View'}" data-tags="${labTag(it)}" data-item="${esc(JSON.stringify(item))}" aria-label="${esc(it.t)}. Open">
  <span class="gm">${m}${isMotion(it) ? `<span class="gplay">${ICON.play} ${it.k === 'vimeo' ? 'Play' : 'Loop'}</span>` : ''}</span>
  <figcaption><span>${proj ? `<b>${esc(proj)}</b>` : ''}${esc(what)}</span><span class="mono">${isMotion(it) ? 'Motion' : 'Still'}</span></figcaption>
</figure>`;
  }).join('\n')}</div></section>` : ''}
</div>
<dialog class="player" id="player" aria-labelledby="pl-t">
  <div class="pbar"><span class="mono ptag"></span><b id="pl-t"></b><a class="pnew mono" target="_blank" rel="noopener">Open in new tab ↗</a><button type="button" class="px" data-close aria-label="Close">✕</button></div>
  <iframe title="" allow="fullscreen; gamepad" loading="lazy"></iframe>
</dialog>
</div>`
}));

/* Notes: a public wall of sticky notes (stored by the notes API in notes-api/, address in config.notesApi) */
const NOTES_API = String(cfg.notesApi || '').replace(/\/+$/, '');
add('notes/index.html', layout({
  page: 'notes', path: url('notes'), title: 'Notes · Faad Shahrukh',
  desc: 'A wall of sticky notes. Write or draw one and stick it anywhere.',
  head: '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500&display=swap">\n',
  scripts: `<script src="${BASE}assets/notes.js?v=${V}" defer></script>\n`,
  body: `<div class="page notes">
${head('ls ./notes', 'Notes', 'A wall for anyone who drops by. Write a line or draw something, then stick it wherever you like. You can take your own notes down later.')}
<div class="ntool sreveal"><button type="button" class="btn" id="nAdd"${NOTES_API ? '' : ' disabled'}><span aria-hidden="true">+</span> Stick a note</button><span class="mono ncount" aria-live="polite"></span><span class="mono nhint">Drag the wall to look around</span></div>
<div class="wallwrap sreveal" id="wallwrap" data-api="${esc(NOTES_API)}" tabindex="0" aria-label="The notes wall. Scroll or drag to look around.">
  <div class="wall" id="wall" role="list"></div>
  <p class="wmsg" id="wmsg">${NOTES_API ? 'Loading the wall…' : 'The wall opens soon.'}</p>
</div>
<div class="placebar" id="placebar" hidden role="region" aria-label="Place your note"><span>Drag your note where you want it</span><span class="perr" role="alert"></span><button type="button" class="btn ghost" id="pBack">Back</button><button type="button" class="btn" id="pStick">Stick it</button></div>
<p class="ntoast" id="ntoast" role="status" aria-live="polite"></p>
<dialog class="nwrite" id="nwrite" aria-labelledby="nw-h">
  <form method="dialog" class="nwf" novalidate>
    <div class="nh"><div><p class="mono">New note</p><h2 id="nw-h">Leave a note</h2></div><button type="button" class="nx" data-close aria-label="Close">✕</button></div>
    <div class="nmode" role="group" aria-label="Kind of note"><button type="button" data-mode="text" aria-pressed="true">Write</button><button type="button" data-mode="draw" aria-pressed="false">Draw</button></div>
    <div class="npad c-y" id="npad">
      <textarea id="nText" maxlength="240" aria-label="Your note" placeholder="Say hi, leave a thought, recommend a book…"></textarea>
      <canvas id="nCanvas" width="360" height="360" aria-label="Drawing pad. Draw with your mouse, finger or pen." hidden></canvas>
      <span class="mono nlen" id="nLen">0 / 240</span>
    </div>
    <div class="nopts">
      <div class="sw" role="group" aria-label="Paper colour">${[['y', 'Yellow'], ['b', 'Blue'], ['p', 'Pink'], ['g', 'Green']].map(([k, l], i) => `<button type="button" class="c-${k}" data-paper="${k}" aria-label="${l} paper" aria-pressed="${!i}"></button>`).join('')}</div>
      <div class="ink" id="nInk" role="group" aria-label="Pen" hidden>${[['k', 'Ink'], ['a', 'Blue'], ['r', 'Red']].map(([k, l], i) => `<button type="button" class="i-${k}" data-ink="${k}" aria-label="${l} pen" aria-pressed="${!i}"></button>`).join('')}<span class="sep"></span>${[[3, 'Fine'], [6, 'Medium'], [11, 'Bold']].map(([w, l], i) => `<button type="button" class="pw" data-w="${w}" aria-label="${l} line" aria-pressed="${i === 1}"><i style="width:${w + 2}px;height:${w + 2}px"></i></button>`).join('')}<span class="sep"></span><button type="button" class="tb" id="nUndo">Undo</button><button type="button" class="tb" id="nClear">Clear</button></div>
    </div>
    <label class="fld"><span>Sign it (optional)</span><input id="nName" maxlength="30" autocomplete="nickname" placeholder="Your name or a nickname"></label>
    <p class="nerr" role="alert" hidden></p>
    <div class="nfoot"><span class="mono">Only you can take it down, from this browser or network</span><div class="nb"><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn" id="nNext">Place it ${ICON.arrow}</button></div></div>
  </form>
</dialog>
</div>`
}));

/* Process (Faad's own steps, from his resume) */
add('process/index.html', layout({
  page: 'process', path: url('process'), title: 'Process · Faad Shahrukh',
  desc: "Faad Shahrukh's design process: explore, research, analyse, ideate, design and test, played on an example website, web app or mobile app.",
  scripts: `<script src="${BASE}assets/howiwork.js?v=${V}" defer></script>\n`,
  body: `<div class="page">
${head('cat process.md', 'How I work', 'Six steps, from first questions to a tested, shipped interface. The same loop runs on every project, sized to the problem.')}
<section class="pp flow" id="how" data-mode="explore" aria-label="How I work: six steps, shown on an example project as you scroll">
  <ol class="steps">${cfg.process.map((p, i) => { const out = String(p.out || '').split(',').map(x => x.trim()).filter(Boolean);
    return `<li class="st${i ? '' : ' on'}" data-i="${i}"><span class="stn mono">${pad2(i + 1)} / ${pad2(cfg.process.length)}</span><h2>${esc(p.t)}</h2><p>${esc(p.d)}</p>${out.length || p.time ? `<dl class="pm">${out.length ? `<div><dt>What you get</dt><dd>${out.map(o => `<span>${esc(o)}</span>`).join('')}</dd></div>` : ''}${p.time ? `<div><dt>Typical time</dt><dd><span>${esc(p.time)}</span></dd></div>` : ''}</dl>` : ''}<code>$ ${esc(p.cmd)}</code></li>`; }).join('')}</ol>
  <div class="stick">
    <div class="ctl"><span class="mono lbl" id="seg-l">Example</span><div class="seg" role="group" aria-labelledby="seg-l">${[['website', 'Website'], ['webapp', 'Web app'], ['mobile', 'Mobile app']].map(([k, l], i) => `<button type="button" data-type="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div>
    <div class="stg"><span class="eg"></span><span class="sp mono" aria-hidden="true"></span><div class="ly ex"></div><div class="ly re"></div><div class="ly an"></div><div class="ly dev"></div><div class="fb" aria-live="polite"></div></div>
    <div class="dots" aria-hidden="true">${cfg.process.map(() => '<i></i>').join('')}</div>
  </div>
</section>
<section class="pnext sreveal" aria-labelledby="pn-h">
  <div><p class="mono">Starting a project?</p><h2 id="pn-h">Every project starts at step one: your goals, your audience, your market.</h2><p>Tell me about yours, or see how the steps played out on real products.</p></div>
  <div class="pnb"><button type="button" class="btn" data-note aria-haspopup="dialog">Drop a mail ${ICON.arrow}</button><a class="btn ghost" href="${url('#work')}" data-cmd="/work">See case studies</a></div>
</section>
</div>`
}));

/* Blog */
add('blog/index.html', layout({
  page: 'blog', path: url('blog'), title: 'Blog · Faad Shahrukh', desc: 'Faad Shahrukh’s thoughts on design, the products he builds and the small details he can’t stop noticing.',
  body: `<div class="page">
${head('ls posts', 'Blog', 'My thoughts on design, the products I build and the small details I can’t stop noticing.')}
${posts.length ? `<ul class="posts sreveal">${posts.map(p => `<li><a href="${p.url}" data-cmd="/blog/${p.slug}"><time datetime="${esc(p.date)}">${esc(nice(p.date))}<br>${p.mins} min read</time><div><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}</div>${p.cover ? `<img src="${img(p.cover)}" alt="" loading="lazy">` : '<span></span>'}</a></li>`).join('')}</ul>`
      : `<div class="empty term"><div class="tx"><span class="p">$</span> ls posts\n<span class="dim">0 posts · first one coming soon</span></div></div>`}
</div>`
}));
posts.forEach((p, i) => { const nx = posts[(i + 1) % posts.length]; add(`blog/${p.slug}/index.html`, layout({
  page: 'post', path: p.url, title: `${p.title} · Faad Shahrukh`, desc: p.summary || p.title,
  body: `<article class="page post">
<div class="cbar mono"><a href="${url('blog')}" data-cmd="/blog">← All posts</a><span>${p.tag ? esc(p.tag) + ' · ' : ''}${p.mins} min read</span></div>
<header class="phead"><p class="mono pmeta"><time datetime="${esc(p.date)}">${esc(nice(p.date))}</time> · Faad Shahrukh</p><h1>${esc(p.title)}</h1>${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ''}</header>
${p.cover ? `<figure class="cover"><img src="${img(p.cover)}" alt="${esc(p.coverAlt || '')}">${p.coverCaption ? `<figcaption>${esc(p.coverCaption)}</figcaption>` : ''}</figure>` : ''}
<div class="body">${p.html}</div>
<footer class="pfoot"><div class="by"><img src="${img('img/portrait.jpg')}" alt="" width="56" height="56"><div><b>Faad Shahrukh</b><span>Senior Product Designer at IRINFOSYS, Dhaka. Questions or thoughts? <a href="mailto:faadshahrukh@gmail.com">faadshahrukh@gmail.com</a></span></div></div>
${posts.length > 1 ? `<a class="next" href="${nx.url}" data-cmd="/blog/${nx.slug}"><span class="mono">Next post</span><strong>${esc(nx.title)} →</strong></a>` : ''}</footer>
</article>`
})); });

/* About */
add('about/index.html', layout({
  page: 'about', path: url('about'), title: 'About · Faad Shahrukh', desc: 'About Faad Shahrukh: Senior Product Designer in Dhaka with 7+ years of experience, freelance since 2018 and in-house since 2022.',
  body: (() => { const R = cfg.resume || {}; const roles = R.roles || []; const isFree = r => /freelance|self-employed/i.test(r.title + ' ' + r.co); const cur = roles.filter(r => /present/i.test(r.when) && !isFree(r)).length; const ong = roles.filter(r => /present/i.test(r.when) && isFree(r)).length;
  return `<div class="page about">
<section class="ahero">
  <div class="aintro">
    <p class="prompt-line"><b>$</b> whoami</p>
    <h1>I design products that <em>cut friction</em> and scale.</h1>
    <p class="lead">I'm Faad, a Senior Product Designer in Dhaka. Since 2018, first freelance and in-house since 2022, I've owned UI/UX and end-to-end customer journeys for apps, web platforms and in-store tools across fintech, telecom messaging, mobility, HealthTech and government.</p>
    <p class="lead">I take products from discovery and MVP definition through launch and iteration, working closely with Product and IT teams, and build tokenised Figma design systems so they stay consistent as they grow.</p>
    <div class="acta">${waBtn('btn')}<a class="btn ghost" href="mailto:${cfg.email}">Email me</a><a class="btn ghost" href="${url('resume')}" data-cmd="/resume">Resume ${ICON.arrow}</a></div>
  </div>
  <figure class="acard">
    <div class="aimg"><img src="${img('portrait.jpg')}" alt="Faad Shahrukh, black-and-white portrait"></div>
    <figcaption>
      <div><b>Faad Shahrukh</b><span>Senior Product Designer</span></div>
      <div class="aloc"><span class="mono">Dhaka, Bangladesh</span><span class="mono"><i class="live"></i><span data-clock>--:--</span> · GMT+6</span></div>
    </figcaption>
  </figure>
</section>

<div class="anow reveal"><i class="live"></i><p><b>Now</b> Senior Product Designer at IRINFOSYS, leading product design and mentoring a small design team for IoT, AI and machine-learning products, and taking on freelance work alongside.</p><a href="${url('now')}" data-cmd="/now">/now ${ICON.arrow}</a></div>

<nav class="ajump scroll" aria-label="On this page"><a href="#experience">Experience</a><a href="#strengths">What I bring</a><a href="#skills">Skills &amp; tools</a><a href="#education">Education</a></nav>

<section class="astats reveal" aria-label="At a glance">${cfg.stats.map(x => `<div><b>${esc(x.n)}</b><span>${esc(x.l)}</span></div>`).join('')}</section>

<section class="asec" id="experience" aria-labelledby="xp-h">
  <div class="aside"><p class="mono">Experience</p><h2 id="xp-h">Where I've worked</h2><p>${roles.length} roles${cur ? `, ${cur} current` : ''}${ong ? `, ${ong} ongoing` : ''}. Open one for the details.</p></div>
  <ol class="tl">${roles.map((r, i) => { const live = /present/i.test(r.when) && !isFree(r); const going = /present/i.test(r.when) && isFree(r); const contract = /contract/i.test(r.title); return `<li class="reveal${live ? ' xcur' : going ? ' ong' : ''}"><details${i === 0 ? ' open' : ''}><summary><span class="dot" aria-hidden="true"></span><span class="when mono">${esc(r.when)}</span><span class="who"><b>${esc(r.title.replace(/\s*\(contract\)/i, ''))}</b><span>${esc(r.co)}</span></span><span class="tags">${live ? '<em class="tg on">Current</em>' : ''}${going ? '<em class="tg go">Ongoing</em>' : ''}${contract ? '<em class="tg">Contract</em>' : ''}</span><span class="chev" aria-hidden="true"></span></summary><ul>${(r.points || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details></li>`; }).join('')}</ol>
</section>

<section class="asec" id="strengths" aria-labelledby="st-h">
  <div class="aside"><p class="mono">What I bring</p><h2 id="st-h">Five things I'm good at</h2></div>
  <div class="cards">${(R.strengths || []).map((x, i) => `<div class="card reveal"><span class="mono">${pad2(i + 1)}</span><h3>${esc(x.k)}</h3><p>${esc(x.v)}</p></div>`).join('')}</div>
</section>

<section class="asec" id="skills" aria-labelledby="sk-h">
  <div class="aside"><p class="mono">Skills &amp; tools</p><h2 id="sk-h">How I work, and with what</h2></div>
  <div class="sk">
    <div class="reveal"><h3>Design expertise <span class="mono">${cfg.skills.length}</span></h3><div class="chips">${cfg.skills.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
    <div class="reveal"><h3>Tools <span class="mono">${cfg.tools.length}</span></h3><div class="chips">${cfg.tools.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
    ${R.languages ? `<div class="reveal"><h3>Languages</h3><div class="chips">${R.languages.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>` : ''}
  </div>
</section>

<section class="asec" id="education" aria-labelledby="ed-h">
  <div class="aside"><p class="mono">Education</p><h2 id="ed-h">Learning, then and now</h2></div>
  <div class="edu">${cfg.education.map(x => `<div class="card reveal"><span class="mono">${esc(x.when)}</span><h3>${esc(x.where)}</h3><p>${esc(x.what)}</p></div>`).join('')}
    ${(R.achievements || []).length ? `<div class="card reveal ach"><span class="mono">Also</span><ul>${R.achievements.map(x => `<li>${esc(x.replace(/\.$/, ''))}</li>`).join('')}</ul></div>` : ''}</div>
</section>

<section class="acta-band reveal" aria-labelledby="cta-h">
  <div><p class="mono">Get in touch</p><h2 id="cta-h">Have a product that needs untangling?</h2><p>Projects, roles or a quick question.</p></div>
  <div class="acta">${waBtn('btn')}<a class="btn ghost" href="mailto:${cfg.email}">${esc(cfg.email)}</a>${SOCIAL.map(([l, u]) => `<a class="btn ghost" href="${u}" target="_blank" rel="noopener">${l} ↗</a>`).join('')}</div>
</section>
</div>`; })()
}));

/* Contact */
add('contact/index.html', layout({
  page: 'contact', path: url('contact'), title: 'Contact · Faad Shahrukh', desc: 'Write to Faad Shahrukh about a project, a role or a collaboration.',
  body: `<div class="page">
${head('mail faadshahrukh@gmail.com', 'Say hello.', 'Projects, roles or a quick question. This opens an email in your own mail app, so nothing is stored here.')}
<form class="compose term sreveal" id="compose"><div class="tb"><i></i><i></i><i></i><span>new message</span></div><div class="tx">
  <label><span>to:</span><input value="${cfg.email}" readonly aria-label="To"></label>
  <label><span>name:</span><input name="name" autocomplete="name" required aria-label="Your name"></label>
  <label><span>email:</span><input name="email" type="email" autocomplete="email" aria-label="Your email (optional)" placeholder="optional"></label>
  <label><span>subject:</span><input name="subject" aria-label="Subject" placeholder="Hello from your portfolio"></label>
  <label class="ta"><span>message:</span><textarea name="message" required aria-label="Message"></textarea></label>
  <div class="act"><button class="btn" type="submit">Send ↵</button><span class="mono">Opens your email app</span></div>
</div></form>
<div class="direct">${waBtn('btn')}<a class="btn ghost" href="mailto:${cfg.email}">${cfg.email}</a>${SOCIAL.slice(0, 1).map(([l, u]) => `<a class="btn ghost" href="${u}" target="_blank" rel="noopener">${l} ↗</a>`).join('')}<a class="btn ghost" href="${url('resume')}" data-cmd="/resume">Resume</a></div>
</div>`
}));

/* Resume */
const R = cfg.resume;
add('resume/index.html', layout({
  page: 'resume', path: url('resume'), title: 'Resume · Faad Shahrukh', desc: 'Resume of Faad Shahrukh, Senior Product Designer.',
  body: `<div class="page cv">
${head('cat resume.md', 'Faad Shahrukh', 'Senior Product Designer · Dhaka, Bangladesh')}
<div class="direct" style="margin:-20px 0 40px"><a class="btn" href="${RESUME_PDF}" download="Faad_Shahrukh_Resume.pdf">Download PDF ↓</a><a class="btn ghost" href="mailto:${cfg.email}">${cfg.email}</a>${waBtn()}<a class="btn ghost" href="https://www.linkedin.com/in/faadshahrukh/" target="_blank" rel="noopener">linkedin.com/in/faadshahrukh ↗</a></div>
<section class="sreveal"><h2>Summary</h2>${R.tagline ? `<p class="big">${esc(R.tagline)}</p>` : ''}<p>${esc(R.summary)}</p></section>
<section class="sreveal"><h2>Experience</h2>${R.roles.map(r => `<div class="role"><h3>${esc(r.title)} · ${esc(r.co)}</h3><span class="mono">${esc(r.when)}</span><ul>${r.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</section>
${R.strengths ? `<section><h2>Core strengths</h2><ul class="kp">${R.strengths.map(x => `<li><b>${esc(x.k)}</b>: ${esc(x.v)}</li>`).join('')}</ul></section>` : ''}
<section><h2>Key projects</h2><ul class="kp">${R.projects.map(x => `<li><b>${esc(x.name)}</b>: ${esc(x.d)}${x.links ? ' ' + x.links.map(l => `<a href="${esc(l.h)}" target="_blank" rel="noopener">${esc(l.l)} ↗</a>`).join(' · ') : ''}</li>`).join('')}</ul></section>
<section><h2>Process</h2><p>${cfg.process.map(s => s.t).join(' → ')}. <a href="${url('process')}" data-cmd="/process" style="color:var(--accent-text)">/process →</a></p></section>
<section><h2>Skills</h2><p><b>Design:</b> ${esc(R.skills.join(', '))}</p><p style="margin-top:8px"><b>Tools:</b> ${esc(R.tools.join(', '))}</p><p style="margin-top:8px"><b>Languages:</b> ${esc(R.languages.join(', '))}</p></section>
<section><h2>Education</h2>${cfg.education.map(e => `<p>${esc(e.where)}: ${esc(e.what)} (${esc(e.when)})</p>`).join('')}</section>
<section><h2>Achievements</h2>${R.achievements.map(a => `<p>${esc(a)}</p>`).join('')}</section>
</div>`
}));

/* Now */
const nowSrc = fs.existsSync(path.join(SRC, 'now.md')) ? frontMatter(read('now.md')) : null;
add('now/index.html', layout({
  page: 'now', path: url('now'), title: 'Now · Faad Shahrukh', desc: 'What Faad Shahrukh is working on and learning right now.',
  body: `<div class="page post">
${head('cat now.md', 'Now', nowSrc?.meta.updated ? `Updated ${esc(nowSrc.meta.updated)} · Dhaka` : 'What I’m working on and learning this month.')}
${nowSrc && nowSrc.body.trim() ? `<div class="body">${md(nowSrc.body)}</div>` : `<div class="empty term"><div class="tx"><span class="p">$</span> cat now.md\n<span class="dim">not written yet · Faad updates this page by hand each month</span></div></div>`}
</div>`
}));

/* 404 */
add('404.html', layout({
  page: '404', path: BASE + '404.html', title: 'Not found · Faad Shahrukh', desc: 'That page does not exist.',
  body: `<div class="page nf" id="nf">
<div class="ph"><h1>Not found.</h1></div>
<div class="term"><div class="tb"><i></i><i></i><i></i><span>faad — zsh</span></div><div class="tx"><span class="p">$</span> open /<span class="asked"></span>
<span class="dim">zsh: command not found: /<span class="asked"></span></span>
<span class="sug"></span></div></div>
<div class="direct"><a class="btn" href="${BASE}" data-cmd="/home">Go home</a><a class="btn ghost" href="${url('#work')}" data-cmd="/work">See the work</a></div>
</div>`
}));

/* ---------- write ---------- */
/* remove pages left over from projects or posts that were deleted (e.g. in the CMS), so they don't stay online */
const keep = new Set(pages.map(([rel]) => rel));
for (const sec of ['work', 'blog']) { const d = path.join(DIR, sec); if (!fs.existsSync(d)) continue;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && !keep.has(`${sec}/${e.name}/index.html`)) { fs.rmSync(path.join(d, e.name), { recursive: true, force: true }); console.log(`removed old page ${sec}/${e.name}/`); } }
for (const [rel, html] of pages) { const f = path.join(DIR, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
/* the 404 page shows the asked path in both "asked" spans */

/* client data */
/* what the transition terminal "runs" for each page: a command and its result */
const RS = cfg.resume;
const routes = {
  [BASE]: [['portfolio --home', `portrait ready · ${featured.length} featured projects`]],
  [url('notes')]: [['ls notes', 'the wall · write or draw one']],
  [url('lab')]: [['ls lab', `${play.length} items · stills and motion`]],
  [url('process')]: [['cat process.md', `${cfg.process.length} steps`], ['play --website --web-app --mobile-app', 'example projects ready']],
  [url('blog')]: [['ls posts', posts.length ? `${posts.length} post${posts.length > 1 ? 's' : ''}` : '0 posts · first one coming soon']],
  [url('about')]: [['whoami', 'Senior Product Designer · Dhaka']],
  [url('contact')]: [['mail --compose faadshahrukh@gmail.com', 'draft ready']],
  [url('resume')]: [['cat resume.md', `${RS.roles.length} roles · ${RS.projects.length} key projects`]],
  [url('now')]: [['cat now.md', 'what Faad is working on']],
};
projects.forEach(p => { routes[p.url] = [[`cat work/${p.slug}.md`, `${p.name}${p.year ? ' · ' + p.year : ''}${p.imgs?.length ? ' · ' + p.imgs.length + ' images' : ''}`]]; });
posts.forEach(p => { routes[p.url] = [[`cat blog/${p.slug}.md`, p.title]]; });
const client = {
  base: BASE, img: IMG, routes,
  pages: [...PAGES, ...EXTRA].map(([id, label, u]) => ({ id, label, url: url(u) })),
  projects: projects.map(p => ({ key: p.key, name: p.name, slug: p.slug, n: p.n, cat: p.cat, url: p.url, featured: p.featured, thumb: img(p.thumb?.src || p.imgs[0]) })),
  featured: featured.map(p => ({ n: p.name, slug: p.slug, img: String(HOME_IMG[p.key] || p.imgs[0]).replace(/^img\//, '') })),
  posts: posts.map(p => ({ slug: p.slug, title: p.title, date: p.date, url: p.url })),
  whoami: cfg.whoami, profile: cfg.profile, email: cfg.email, wa: cfg.whatsapp || "",
};
fs.writeFileSync(path.join(DIR, 'assets/data.js'), `/* generated by build.mjs: do not edit */
window.SITE=${JSON.stringify(client)};
SITE.url=id=>!id?SITE.base:id[0]==='#'?SITE.base+id:SITE.base+id+'/';
SITE.fallback=t=>{const F=${JSON.stringify(cfg.fallback)};return /process|approach|how do you/i.test(t)?F.process:/trade/i.test(t)?F.trade:/work|open|hire|irinfosys|job/i.test(t)?F.work:F.def};
`);

/* sitemap, rss, robots */
const abs = p => (SITEURL || '') + p;
const allUrls = [BASE, ...[...PAGES.slice(1), ...EXTRA].filter(([, , u]) => !u.startsWith('#')).map(([, , u]) => url(u)), ...projects.map(p => p.url), ...posts.map(p => p.url)];
fs.writeFileSync(path.join(DIR, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls.map(u => `  <url><loc>${esc(abs(u))}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIR, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Faad Shahrukh · Blog</title><link>${esc(abs(url('blog')))}</link><description>Faad Shahrukh’s thoughts on design, the products he builds and the small details he can’t stop noticing.</description>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${esc(abs(p.url))}</link><guid>${esc(abs(p.url))}</guid>${p.date ? `<pubDate>${new Date(p.date).toUTCString()}</pubDate>` : ''}<description>${esc(p.summary || '')}</description></item>`).join('\n')}\n</channel></rss>\n`);
fs.writeFileSync(path.join(DIR, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: ${BASE}admin/\n${SITEURL ? `Sitemap: ${SITEURL}${BASE}sitemap.xml\n` : ''}`);
console.log(`built ${pages.length} pages · ${projects.length} case studies · ${posts.length} posts · base ${BASE}`);
