/* the same tiny Markdown as build.mjs, so the preview matches the site */
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
export function md(src: string, img: (p: string) => string) {
  const inline = (s: string) => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, p) => `<img src="${/^img\//.test(p) ? img(p) : p}" alt="${alt}">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
  const lines = src.replace(/\r/g, '').split('\n'); const out: string[] = []; let i = 0
  while (i < lines.length) {
    const l = lines[i]
    if (!l.trim()) { i++; continue }
    if (l.startsWith('```')) { const b: string[] = []; i++; while (i < lines.length && !lines[i].startsWith('```')) b.push(lines[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue }
    const fg = l.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/); if (fg) { const src = /^img\//.test(fg[2]) ? img(fg[2]) : fg[2]; out.push(`<figure><img src="${esc(src)}" alt="${esc(fg[1])}">${fg[3] ? `<figcaption>${inline(fg[3])}</figcaption>` : ''}</figure>`); i++; continue }
    if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue }
    const h = l.match(/^(#{1,4})\s+(.*)/); if (h) { const n = Math.min(4, h[1].length + 1); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue }
    if (/^>\s?/.test(l)) { const b: string[] = []; while (i < lines.length && /^>\s?/.test(lines[i])) b.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote><p>${inline(b.join(' '))}</p></blockquote>`); continue }
    if (/^\s*[-*]\s+/.test(l)) { const b: string[] = []; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) b.push(`<li>${inline(lines[i++].replace(/^\s*[-*]\s+/, ''))}</li>`); out.push(`<ul>${b.join('')}</ul>`); continue }
    if (/^\s*\d+\.\s+/.test(l)) { const b: string[] = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) b.push(`<li>${inline(lines[i++].replace(/^\s*\d+\.\s+/, ''))}</li>`); out.push(`<ol>${b.join('')}</ol>`); continue }
    const b: string[] = []; while (i < lines.length && lines[i].trim() && !/^(#|>|```|\s*[-*]\s|\s*\d+\.\s|!\[|---+\s*$)/.test(lines[i])) b.push(lines[i++])
    out.push(`<p>${inline(b.join(' '))}</p>`)
  }
  return out.join('\n')
}
