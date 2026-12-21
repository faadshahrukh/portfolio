import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'

/* Local mode (npm run dev): read and write the site's files on disk instead of GitHub.
   Open http://localhost:5175/?local to edit the working copy, then run `npm run build` in the repo root. */
const ROOT = path.resolve(__dirname, '..')
function localRepo(): Plugin {
  const safe = (p: string) => { const f = path.resolve(ROOT, p); if (!f.startsWith(ROOT + path.sep)) throw new Error('outside repo'); return f }
  return {
    name: 'local-repo',
    configureServer(server) {
      server.middlewares.use('/__local', async (req, res) => {
        try {
          const u = new URL(req.url || '/', 'http://x')
          if (req.method === 'GET' && u.pathname === '/file') {
            const f = safe(u.searchParams.get('path') || '')
            if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('not found') }
            res.setHeader('content-type', 'application/octet-stream'); return res.end(fs.readFileSync(f))
          }
          if (req.method === 'GET' && u.pathname === '/list') {
            const d = safe(u.searchParams.get('dir') || '')
            const out = fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).map(e => ({ name: e.name, path: path.relative(ROOT, path.join(d, e.name)).split(path.sep).join('/'), type: e.isDirectory() ? 'dir' : 'file' })) : []
            res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(out))
          }
          if (req.method === 'POST' && u.pathname === '/commit') {
            let body = ''; for await (const c of req) body += c
            const { files } = JSON.parse(body) as { files: { path: string; base64?: string; delete?: boolean }[] }
            for (const f of files) { const p = safe(f.path); if (f.delete) { if (fs.existsSync(p)) fs.unlinkSync(p) } else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(f.base64 || '', 'base64')) } }
            res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ ok: true, sha: 'local' }))
          }
          res.statusCode = 404; res.end()
        } catch (e) { res.statusCode = 400; res.end(String(e)) }
      })
    },
  }
}

export default defineConfig({
  base: process.env.CMS_BASE || '/portfolio/admin/',
  plugins: [react(), tailwindcss(), localRepo()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: { port: 5175 },
  build: { chunkSizeWarningLimit: 800 },
})
