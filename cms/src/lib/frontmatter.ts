import type { Post, Now } from './types'
/* matches build.mjs: a "---" block of key: value lines, then the Markdown body */
export function parse(src: string) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/)
  const meta: Record<string, string> = {}
  if (m) for (const line of m[1].split('\n')) { const k = line.match(/^(\w+):\s*(.*)$/); if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, '') }
  return { meta, body: m ? src.slice(m[0].length) : src }
}
const val = (v: string) => /[:#]|^\s|\s$/.test(v) ? JSON.stringify(v) : v
export function postToText(p: Post) {
  const lines = [`title: ${val(p.title)}`, `date: ${p.date}`]
  if (p.summary) lines.push(`summary: ${val(p.summary)}`)
  if (p.draft) lines.push('draft: true')
  for (const [k, v] of Object.entries(p.extra)) if (v) lines.push(`${k}: ${val(v)}`)
  return `---\n${lines.join('\n')}\n---\n\n${p.body.replace(/^\n+/, '').replace(/\s*$/, '\n')}`
}
export function textToPost(slug: string, src: string): Post {
  const { meta, body } = parse(src)
  const { title = '', date = '', summary = '', draft = '', ...extra } = meta
  return { slug, title, date, summary, draft: draft === 'true', body: body.replace(/^\n+/, ''), extra }
}
export function nowToText(n: Now) { return `---\nupdated: ${n.updated}\n---\n\n${n.body.replace(/^\n+/, '').replace(/\s*$/, '\n')}` }
export function textToNow(src: string): Now { const { meta, body } = parse(src); return { updated: meta.updated || '', body } }
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
