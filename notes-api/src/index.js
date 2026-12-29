/* Notes wall API.
   GET    /notes                public list (newest 400); each note says if it's yours (same network)
   POST   /notes                add a note; returns it with a delete token for this browser
   DELETE /notes/:id            remove your note: same browser (token) or same network (IP)
   GET    /admin/notes          everything, for the CMS
   DELETE /admin/notes/:id      remove any note        (?sender=<hash> removes all from one sender)
   Admin calls carry the CMS's GitHub token; it must be able to push to env.REPO.
   IPs are never stored, only a salted hash of them. */

const PAPER = ['y', 'b', 'p', 'g'];
const INK = ['k', 'a', 'r'];
const BLOCK = /\b(fuck|shit|cunt|nigg|fag|retard|whore|slut|porn|xxx|casino|viagra|crypto ?pump)\w*/i;
const LINK = /(https?:\/\/|www\.|\.(com|net|xyz|ru|io|ly)\b)/i;
let ready = null;
/* defaults, so the worker also runs when deployed from the Cloudflare dashboard without wrangler.toml */
const DEF_REPO = 'faadshahrukh/portfolio';
const DEF_ORIGINS = 'https://faadshahrukh.github.io,http://localhost:5173,http://localhost:5174,http://localhost:5175';
const adminOk = new Map();

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));

async function setup(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, kind TEXT NOT NULL, body TEXT NOT NULL, name TEXT, color TEXT, x REAL, y REAL, r REAL, sender TEXT, tok TEXT, created INTEGER)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS notes_created ON notes (created)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS notes_sender ON notes (sender, created)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`),
    env.DB.prepare(`INSERT OR IGNORE INTO meta (k, v) VALUES ('salt', ?)`).bind(rand(24)),
  ]);
  return (await env.DB.prepare(`SELECT v FROM meta WHERE k = 'salt'`).first()).v;
}

const pub = (n, me) => ({ id: n.id, kind: n.kind, body: n.kind === 'draw' ? JSON.parse(n.body) : n.body, name: n.name || '', color: n.color, x: n.x, y: n.y, r: n.r, created: n.created, own: !!me && n.sender === me });

function clean(s, max) { return String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max); }

function validInk(ink) {
  if (!Array.isArray(ink) || !ink.length || ink.length > 300) return null;
  let total = 0; const out = [];
  for (const s of ink) {
    if (!s || typeof s.d !== 'string' || !/^M[\d ML]+$/.test(s.d) || !INK.includes(s.c) || ![3, 6, 11].includes(s.w)) return null;
    total += s.d.length; out.push({ c: s.c, w: s.w, d: s.d });
  }
  return total <= 40000 ? out : null;
}

async function isAdmin(req, env) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) return false;
  const k = await sha(t), hit = adminOk.get(k);
  if (hit && hit > Date.now()) return true;
  const r = await fetch(`${env.GITHUB_API || 'https://api.github.com'}/repos/${env.REPO || DEF_REPO}`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-notes' } });
  if (!r.ok) return false;
  const j = await r.json();
  if (!j.permissions?.push) return false;
  adminOk.set(k, Date.now() + 10 * 60e3);
  return true;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ORIGINS || DEF_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Note-Token', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const salt = await (ready ??= setup(env).catch(e => { ready = null; throw e; }));
      const ip = req.headers.get('CF-Connecting-IP') || 'local'; // set by Cloudflare, can't be faked by visitors
      const me = (await sha(salt + ip)).slice(0, 32);
      const { pathname, searchParams } = new URL(req.url);
      const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean);

      if (parts[0] === 'notes' && parts.length === 1 && req.method === 'GET') {
        const { results } = await env.DB.prepare(`SELECT * FROM notes ORDER BY created DESC LIMIT 400`).all();
        return json({ notes: results.reverse().map(n => pub(n, me)) });
      }

      if (parts[0] === 'notes' && parts.length === 1 && req.method === 'POST') {
        if (origin && !allowed.includes(origin)) return json({ error: 'Not allowed from this site.' }, 403);
        if ((req.headers.get('Content-Length') | 0) > 60000) return json({ error: 'That note is too big.' }, 413);
        const b = await req.json().catch(() => null);
        if (!b) return json({ error: 'Bad request.' }, 400);
        const kind = b.kind === 'draw' ? 'draw' : 'text';
        const name = clean(b.name, 30).replace(/\n/g, ' ');
        let body;
        if (kind === 'text') { body = clean(b.text, 240); if (!body) return json({ error: 'Write something first.' }, 422); }
        else { const ink = validInk(b.ink); if (!ink) return json({ error: 'That drawing couldn’t be saved.' }, 422); body = JSON.stringify(ink); }
        if (BLOCK.test(`${kind === 'text' ? body : ''} ${name}`)) return json({ error: 'Let’s keep the wall kind. Try different words?' }, 422);
        if (LINK.test(`${kind === 'text' ? body : ''} ${name}`)) return json({ error: 'Links aren’t allowed on the wall.' }, 422);
        const recent = await env.DB.prepare(`SELECT COUNT(*) AS c FROM notes WHERE sender = ? AND created > ?`).bind(me, Date.now() - 10 * 60e3).first();
        if (recent.c >= 5) return json({ error: 'That’s a lot of notes. Try again in a few minutes.' }, 429);
        const num = v => Math.min(1, Math.max(0, Number(v) || 0));
        const n = { id: rand(6), kind, body, name, color: PAPER.includes(b.color) ? b.color : 'y', x: num(b.x), y: num(b.y), r: Math.round((Math.random() * 8 - 4) * 10) / 10, sender: me, created: Date.now() };
        const token = rand(18);
        await env.DB.prepare(`INSERT INTO notes (id, kind, body, name, color, x, y, r, sender, tok, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(n.id, n.kind, n.body, n.name, n.color, n.x, n.y, n.r, n.sender, await sha(token), n.created).run();
        return json({ note: pub(n, me), token }, 201);
      }

      if (parts[0] === 'notes' && parts.length === 2 && req.method === 'DELETE') {
        const n = await env.DB.prepare(`SELECT sender, tok FROM notes WHERE id = ?`).bind(parts[1]).first();
        if (!n) return json({ ok: true });
        const t = req.headers.get('X-Note-Token');
        if (n.sender !== me && !(t && (await sha(t)) === n.tok)) return json({ error: 'Only the person who stuck this note can remove it.' }, 403);
        await env.DB.prepare(`DELETE FROM notes WHERE id = ?`).bind(parts[1]).run();
        return json({ ok: true });
      }

      if (parts[0] === 'admin') {
        if (!(await isAdmin(req, env))) return json({ error: 'Sign in to the CMS with a GitHub token that can publish to the site.' }, 401);
        if (parts[1] === 'notes' && parts.length === 2 && req.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM notes ORDER BY created DESC`).all();
          return json({ notes: results.map(n => ({ ...pub(n), sender: n.sender.slice(0, 8) })) });
        }
        if (parts[1] === 'notes' && req.method === 'DELETE') {
          const s = searchParams.get('sender');
          if (s && /^[0-9a-f]{8}$/.test(s)) { const r = await env.DB.prepare(`DELETE FROM notes WHERE substr(sender, 1, 8) = ?`).bind(s).run(); return json({ ok: true, removed: r.meta.changes }); }
          if (parts[2]) { await env.DB.prepare(`DELETE FROM notes WHERE id = ?`).bind(parts[2]).run(); return json({ ok: true }); }
        }
      }
      return json({ error: 'Not found.' }, 404);
    } catch (e) {
      return json({ error: 'Something went wrong on the notes server.' }, 500);
    }
  },
};
