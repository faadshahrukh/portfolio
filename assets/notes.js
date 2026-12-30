/* Notes wall: load notes from the notes API, write or draw a new one, place it, stick it, remove your own. */
(() => {
  const wrap = document.getElementById('wallwrap'); if (!wrap) return;
  const API = wrap.dataset.api, wall = document.getElementById('wall'), msg = document.getElementById('wmsg');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const W = 2400, H = 1500, N = 200; // wall size and note size, in px
  const INK = { k: '#24303d', a: '#0044ff', r: '#e5484d' };
  const toast = t => { const el = $('#ntoast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3200); };
  const tokens = (() => { try { return JSON.parse(localStorage.getItem('notes.tok') || '{}') } catch { return {} } })();
  const saveTok = () => { try { localStorage.setItem('notes.tok', JSON.stringify(tokens)) } catch { /* private mode: this tab only */ } };
  const ago = t => { const m = Math.round((Date.now() - t) / 60e3); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; const d = Math.round(h / 24); return d < 30 ? d + ' d ago' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  let notes = [];
  /* full-width wall with equal margins: size it from the page's visible width (which excludes the scrollbar) */
  const fit = () => { const b = document.body.getBoundingClientRect(), p = wrap.parentElement, pr = p.getBoundingClientRect(), pl = parseFloat(getComputedStyle(p).paddingLeft) || 0;
    const g = innerWidth <= 600 ? 10 : Math.min(32, Math.max(12, innerWidth * .02));
    [wrap, document.querySelector('.ntool')].forEach(el => { if (!el) return; el.style.width = (b.width - 2 * g) + 'px'; el.style.marginLeft = (b.left + g - pr.left - pl) + 'px' }); };
  fit(); addEventListener('resize', fit);

  /* ---------- drawing: strokes are {c,w,d} with d = "M x y L x y …" on a 360 grid ---------- */
  const svgFor = ink => `<svg viewBox="0 0 360 360" aria-hidden="true">${ink.map(s => `<path d="${s.d.replace(/[^\dML ]/g, '')}" stroke="${INK[s.c] || INK.k}" stroke-width="${+s.w || 6}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
  function noteEl(n, ghost) {
    const el = document.createElement('article');
    el.className = `sn c-${n.color || 'y'}${ghost ? ' ghost' : ''}`; el.setAttribute('role', ghost ? 'group' : 'listitem');
    el.style.left = Math.round(n.x * (W - N)) + 'px'; el.style.top = Math.round(n.y * (H - N)) + 'px'; el.style.setProperty('--r', (n.r || 0) + 'deg');
    const who = n.name ? `${n.name}` : 'Someone';
    const inner = n.kind === 'draw' ? `<div class="snd">${svgFor(n.body)}</div>` : `<p class="snt${n.body.length > 170 ? ' s3' : n.body.length > 90 ? ' s2' : ''}"></p>`;
    el.innerHTML = `${inner}<footer><span class="mono who"></span><span class="mono when">${ghost ? 'new' : ago(n.created)}</span></footer>`;
    if (n.kind !== 'draw') el.querySelector('.snt').textContent = n.body;
    el.querySelector('.who').textContent = (n.name ? '— ' : '') + (n.name || (n.own || tokens[n.id] ? 'you' : ''));
    el.setAttribute('aria-label', n.kind === 'draw' ? `Drawing by ${who}` : `Note from ${who}: ${n.body}`);
    if (!ghost && (n.own || tokens[n.id])) {
      el.classList.add('mine');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sdel'; b.setAttribute('aria-label', 'Remove your note'); b.textContent = '✕';
      b.addEventListener('click', e => { e.stopPropagation(); confirmDel(el, n) }); el.appendChild(b);
    }
    el.dataset.id = n.id || '';
    return el;
  }
  function render() {
    wall.querySelectorAll('.sn:not(.ghost)').forEach(e => e.remove());
    notes.forEach(n => wall.appendChild(noteEl(n)));
    $('.ncount').textContent = notes.length ? `${notes.length} note${notes.length > 1 ? 's' : ''} on the wall` : '';
    msg.hidden = !!notes.length; if (!notes.length) msg.textContent = API ? 'No notes yet. Be the first to stick one.' : 'The wall opens soon.';
  }
  const centerOn = (x, y, smooth) => wrap.scrollTo({ left: x * (W - N) + N / 2 - wrap.clientWidth / 2, top: y * (H - N) + N / 2 - wrap.clientHeight / 2, behavior: smooth ? 'smooth' : 'instant' });

  async function load(first) {
    if (!API) { render(); centerOn(.5, .5); return; }
    try {
      const r = await fetch(API + '/notes', { cache: 'no-store' }); if (!r.ok) throw 0;
      notes = (await r.json()).notes || [];
      for (const id of Object.keys(tokens)) if (!notes.some(n => n.id === id)) delete tokens[id];
      saveTok(); render();
      if (first) { const last = notes[notes.length - 1]; last ? centerOn(last.x, last.y) : centerOn(.5, .5); }
    } catch { if (first) { msg.hidden = false; msg.textContent = 'The wall couldn’t load. Try again in a moment.'; centerOn(.5, .5); } }
  }

  /* ---------- remove your own note ---------- */
  function confirmDel(el, n) {
    if (el.querySelector('.sconf')) return;
    const c = document.createElement('div'); c.className = 'sconf';
    c.innerHTML = '<p>Take this note down?</p><div><button type="button" class="y">Remove</button><button type="button" class="n">Keep</button></div>';
    el.appendChild(c); c.querySelector('.n').focus();
    c.querySelector('.n').onclick = e => { e.stopPropagation(); c.remove(); el.querySelector('.sdel')?.focus() };
    c.querySelector('.y').onclick = async e => {
      e.stopPropagation(); c.querySelector('.y').disabled = true;
      try {
        const r = await fetch(`${API}/notes/${encodeURIComponent(n.id)}`, { method: 'DELETE', headers: tokens[n.id] ? { 'X-Note-Token': tokens[n.id] } : {} });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error);
        delete tokens[n.id]; saveTok(); notes = notes.filter(x => x.id !== n.id);
        el.classList.add('gone'); setTimeout(render, 380); toast('Your note is off the wall.');
      } catch (err) { c.remove(); toast(err.message || 'Couldn’t remove it. Try again.') }
    };
  }

  /* ---------- drag the wall to look around (mouse and pen; touch scrolls natively) ---------- */
  let pan = null;
  wrap.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('.sn,button')) return; pan = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop, id: e.pointerId }; wrap.classList.add('panning') });
  addEventListener('pointermove', e => { if (pan && e.pointerId === pan.id) { wrap.scrollLeft = pan.l - (e.clientX - pan.x); wrap.scrollTop = pan.t - (e.clientY - pan.y) } });
  addEventListener('pointerup', () => { pan = null; wrap.classList.remove('panning') });

  /* ---------- writing or drawing a note ---------- */
  const dlg = $('#nwrite'), pad = $('#npad'), ta = $('#nText'), cv = $('#nCanvas'), cx = cv.getContext('2d'), err = dlg.querySelector('.nerr');
  let mode = 'text', paper = 'y', ink = 'k', width = 6, strokes = [], cur = null;
  const cursor = document.getElementById('cur');
  const openDlg = () => { err.hidden = true; if (cursor) dlg.appendChild(cursor); dlg.showModal(); (mode === 'text' ? ta : cv).focus?.() };
  dlg.addEventListener('close', () => { if (cursor) document.body.appendChild(cursor) });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close() });
  const press = (sel, btn) => $$(sel).forEach(b => b.setAttribute('aria-pressed', b === btn));
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; press('[data-mode]', b); ta.hidden = mode !== 'text'; cv.hidden = mode !== 'draw'; $('#nInk').hidden = mode !== 'draw'; $('#nLen').hidden = mode !== 'text'; pad.classList.toggle('drawing', mode === 'draw'); if (mode === 'draw') sizeCanvas(); err.hidden = true }));
  $$('[data-paper]').forEach(b => b.addEventListener('click', () => { paper = b.dataset.paper; press('[data-paper]', b); pad.className = pad.className.replace(/c-\w/, 'c-' + paper) }));
  $$('[data-ink]').forEach(b => b.addEventListener('click', () => { ink = b.dataset.ink; press('[data-ink]', b) }));
  $$('[data-w]').forEach(b => b.addEventListener('click', () => { width = +b.dataset.w; press('[data-w]', b) }));
  ta.addEventListener('input', () => { $('#nLen').textContent = `${ta.value.length} / 240`; err.hidden = true });

  function sizeCanvas() { const d = Math.min(devicePixelRatio || 1, 2), px = Math.round(360 * d); if (cv.width !== px) { cv.width = cv.height = px; } redraw(); }
  function redraw() { const k = cv.width / 360; cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, 360, 360); cx.lineCap = cx.lineJoin = 'round';
    for (const s of strokes.concat(cur ? [cur] : [])) { cx.strokeStyle = INK[s.c]; cx.lineWidth = s.w; cx.beginPath(); s.p.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); if (s.p.length === 1) cx.lineTo(s.p[0][0] + .1, s.p[0][1]); cx.stroke() } }
  const pt = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(360, Math.round((e.clientX - r.left) / r.width * 360))), Math.max(0, Math.min(360, Math.round((e.clientY - r.top) / r.height * 360)))] };
  const inkLen = () => strokes.reduce((t, s) => t + s.p.length * 8, 0);
  cv.addEventListener('pointerdown', e => { if (inkLen() > 38000) { err.textContent = 'That’s all the ink one note can hold.'; err.hidden = false; return } cv.setPointerCapture(e.pointerId); cur = { c: ink, w: width, p: [pt(e)] }; redraw(); e.preventDefault() });
  cv.addEventListener('pointermove', e => { if (!cur) return; for (const ev of e.getCoalescedEvents?.() || [e]) { const p = pt(ev), l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 2.5) cur.p.push(p) } redraw() });
  const endStroke = () => { if (cur) { strokes.push(cur); cur = null; err.hidden = true; redraw() } };
  cv.addEventListener('pointerup', endStroke); cv.addEventListener('pointercancel', endStroke);
  $('#nUndo').addEventListener('click', () => { strokes.pop(); redraw() });
  $('#nClear').addEventListener('click', () => { strokes = []; redraw() });
  const toInk = () => strokes.map(s => ({ c: s.c, w: s.w, d: s.p.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('') }));

  /* ---------- placing it on the wall ---------- */
  let ghost = null, draft = null;
  const bar = $('#placebar'), perr = bar.querySelector('.perr');
  function draftNote() {
    if (mode === 'text') { const t = ta.value.trim(); if (!t) { err.textContent = 'Write something first.'; err.hidden = false; ta.focus(); return null } return { kind: 'text', body: t } }
    if (!strokes.length) { err.textContent = 'Draw something first.'; err.hidden = false; return null }
    return { kind: 'draw', body: toInk() };
  }
  $('#nNext').addEventListener('click', () => {
    const d = draftNote(); if (!d) return;
    const x = Math.min(1, Math.max(0, (wrap.scrollLeft + wrap.clientWidth / 2 - N / 2) / (W - N))), y = Math.min(1, Math.max(0, (wrap.scrollTop + wrap.clientHeight / 2 - N / 2) / (H - N)));
    draft = { ...d, name: $('#nName').value.trim().slice(0, 30), color: paper, x, y, r: 0 };
    dlg.close(); ghost?.remove(); ghost = noteEl(draft, true); ghost.tabIndex = 0; ghost.setAttribute('aria-label', 'Your new note. Drag it, or move it with the arrow keys, then press Enter to stick it.');
    wall.appendChild(ghost); wrap.classList.add('placing'); bar.hidden = false; perr.textContent = ''; msg.hidden = true;
    wrap.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => ghost?.focus({ preventScroll: true }), 300);
  });
  const moveGhost = (x, y) => { draft.x = Math.min(1, Math.max(0, x)); draft.y = Math.min(1, Math.max(0, y)); ghost.style.left = Math.round(draft.x * (W - N)) + 'px'; ghost.style.top = Math.round(draft.y * (H - N)) + 'px' };
  let drag = null;
  wall.addEventListener('pointerdown', e => { if (!ghost || !e.target.closest('.ghost')) return; ghost.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, gx: draft.x, gy: draft.y }; ghost.classList.add('lift'); e.preventDefault() });
  wall.addEventListener('pointermove', e => { if (!drag) return; moveGhost(drag.gx + (e.clientX - drag.x) / (W - N), drag.gy + (e.clientY - drag.y) / (H - N));
    const r = wrap.getBoundingClientRect(), m = 40; if (e.clientX > r.right - m) wrap.scrollLeft += 12; if (e.clientX < r.left + m) wrap.scrollLeft -= 12; if (e.clientY > r.bottom - m) wrap.scrollTop += 12; if (e.clientY < r.top + m) wrap.scrollTop -= 12 });
  const drop = () => { if (drag) { drag = null; ghost?.classList.remove('lift') } };
  wall.addEventListener('pointerup', drop); wall.addEventListener('pointercancel', drop);
  wall.addEventListener('keydown', e => { if (!ghost || e.target !== ghost) return; const s = (e.shiftKey ? 80 : 20);
    const k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (k) { e.preventDefault(); moveGhost(draft.x + k[0] / (W - N), draft.y + k[1] / (H - N)); ghost.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
    else if (e.key === 'Enter') { e.preventDefault(); stick() } else if (e.key === 'Escape') back() });
  function endPlacing() { ghost?.remove(); ghost = null; wrap.classList.remove('placing'); bar.hidden = true; msg.hidden = !!notes.length }
  function back() { endPlacing(); openDlg() }
  async function stick() {
    const b = $('#pStick'); if (b.disabled) return; b.disabled = true; perr.textContent = '';
    try {
      const payload = { kind: draft.kind, name: draft.name, color: draft.color, x: draft.x, y: draft.y, ...(draft.kind === 'text' ? { text: draft.body } : { ink: draft.body }) };
      const r = await fetch(API + '/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Couldn’t stick it. Try again.');
      tokens[j.note.id] = j.token; saveTok(); notes.push(j.note); endPlacing(); render();
      const el = wall.querySelector(`[data-id="${j.note.id}"]`); el?.classList.add('fresh');
      ta.value = ''; strokes = []; $('#nLen').textContent = '0 / 240'; redraw(); toast('Stuck. Thanks for the note!');
    } catch (e) { perr.textContent = e.message } finally { b.disabled = false }
  }
  $('#pStick').addEventListener('click', stick); $('#pBack').addEventListener('click', back);
  $('#nAdd').addEventListener('click', () => { if (API) openDlg() });

  load(true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !ghost) load(false) });
})();
