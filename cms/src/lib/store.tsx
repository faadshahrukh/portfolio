import * as React from 'react'
import type { Repo, FileChange, DeployState } from './repo'
import { textToB64 } from './repo'
import type { Project, PlayItem, Config, Post, Now, CaseStudy } from './types'
import { textToPost, postToText, textToNow, nowToText } from './frontmatter'

export type Content = { projects: Project[]; play: PlayItem[]; config: Config; posts: Post[]; now: Now | null }
type Media = Record<string, { base64: string; url: string }>

const P = { projects: '_src/projects.json', play: '_src/playground.json', config: '_src/config.json', posts: '_src/posts', now: '_src/now.md' }

/* empty case-study fields are dropped, because the site renders any field that exists */
function cleanCase(c: CaseStudy | null): CaseStudy | null {
  if (!c) return null
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(c)) {
    if (Array.isArray(v)) {
      const items = v.filter(x => typeof x === 'string' ? x.trim() : x && Object.values(x).some(y => String(y ?? '').trim()))
      if (items.length) out[k] = items
    } else if (typeof v === 'string') { if (v.trim()) out[k] = v } else if (v != null) out[k] = v
  }
  return Object.keys(out).length ? out as CaseStudy : null
}

/* the exact files the site is built from; formatting matches the existing JSON (1-space indent) */
export function serialize(c: Content): Record<string, string | null> {
  const files: Record<string, string | null> = {}
  files[P.projects] = JSON.stringify(c.projects.map((p, i) => ({ ...p, n: i + 1, caseStudy: cleanCase(p.caseStudy) })), null, 1)
  files[P.play] = JSON.stringify(c.play, null, 1)
  files[P.config] = JSON.stringify(c.config, null, 1)
  for (const p of c.posts) files[`${P.posts}/${p.slug}.md`] = postToText(p)
  if (c.now) files[P.now] = nowToText(c.now)
  return files
}

type Store = {
  repo: Repo
  content: Content | null
  loading: boolean
  error: string | null
  set: <K extends keyof Content>(k: K, v: Content[K] | ((old: Content[K]) => Content[K])) => void
  media: Media
  addMedia: (path: string, base64: string, url: string) => void
  preview: (path: string) => string
  changes: { path: string; kind: 'added' | 'changed' | 'deleted' }[]
  publish: (message: string) => Promise<{ sha: string; url?: string }>
  discard: () => void
  reload: () => Promise<void>
  deploy: DeployState | null
  listImages: () => Promise<string[]>
}

const Ctx = React.createContext<Store | null>(null)
export const useStore = () => { const s = React.useContext(Ctx); if (!s) throw new Error('no store'); return s }

export function StoreProvider({ repo, children }: { repo: Repo; children: React.ReactNode }) {
  const [content, setContent] = React.useState<Content | null>(null)
  const [base, setBase] = React.useState<Record<string, string | null>>({})
  const [shas, setShas] = React.useState<Record<string, string | null>>({})
  const [media, setMedia] = React.useState<Media>({})
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [deploy, setDeploy] = React.useState<DeployState | null>(null)
  const loaded = React.useRef<Content | null>(null)

  const reload = React.useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [pj, pl, cf, nw, list] = await Promise.all([repo.read(P.projects), repo.read(P.play), repo.read(P.config), repo.read(P.now), repo.list(P.posts)])
      if (!pj || !pl || !cf) throw new Error('This repository doesn’t look like the portfolio: _src/projects.json, playground.json or config.json is missing.')
      const postFiles = list.filter(e => e.type === 'file' && e.name.endsWith('.md') && !e.name.startsWith('_'))
      const postsRaw = await Promise.all(postFiles.map(async e => ({ e, f: await repo.read(e.path) })))
      const c: Content = {
        projects: JSON.parse(pj.text), play: JSON.parse(pl.text), config: JSON.parse(cf.text),
        posts: postsRaw.filter(x => x.f).map(x => textToPost(x.e.name.replace(/\.md$/, ''), x.f!.text)).sort((a, b) => b.date.localeCompare(a.date)),
        now: nw ? textToNow(nw.text) : null,
      }
      const s: Record<string, string | null> = { [P.projects]: pj.sha, [P.play]: pl.sha, [P.config]: cf.sha, [P.now]: nw?.sha ?? null }
      postsRaw.forEach(x => { s[x.e.path] = x.f?.sha ?? null })
      loaded.current = c
      setContent(c); setBase(serialize(c)); setShas(s); setMedia({})
    } catch (e) { setError((e as Error).message) }
    setLoading(false)
  }, [repo])

  React.useEffect(() => { reload() }, [reload])

  const set: Store['set'] = (k, v) => setContent(c => c && ({ ...c, [k]: typeof v === 'function' ? (v as (o: unknown) => unknown)(c[k]) : v }))

  const current = React.useMemo(() => content ? serialize(content) : {}, [content])
  const changes = React.useMemo(() => {
    const out: Store['changes'] = []
    for (const [path, text] of Object.entries(current)) {
      if (!(path in base)) out.push({ path, kind: 'added' })
      else if (base[path] !== text) out.push({ path, kind: 'changed' })
    }
    for (const path of Object.keys(base)) if (!(path in current)) out.push({ path, kind: 'deleted' })
    for (const path of Object.keys(media)) out.push({ path, kind: 'added' })
    return out
  }, [current, base, media])

  const publish = async (message: string) => {
    if (!changes.length) throw new Error('Nothing to publish.')
    // someone (or another tab) changed these files since they were loaded: don't overwrite their work
    const edited = changes.filter(c => !(c.path in media) && c.kind !== 'added').map(c => c.path)
    if (repo.kind === 'github' && edited.length) {
      const now = await repo.shas(edited)
      const moved = edited.filter(p => (now[p] ?? null) !== (shas[p] ?? null))
      if (moved.length) throw new Error(`Changed on GitHub since you opened the CMS: ${moved.join(', ')}. Copy anything you need, then reload.`)
    }
    const files: FileChange[] = changes.map(c => c.path in media ? { path: c.path, base64: media[c.path].base64 }
      : c.kind === 'deleted' ? { path: c.path, delete: true } : { path: c.path, base64: textToB64(current[c.path]!) })
    const r = await repo.commit(files, message)
    setBase(current); setMedia({})
    if (repo.kind === 'github') {
      const fresh = await repo.shas(Object.keys(current)); setShas(fresh)
      setDeploy({ status: 'queued', sha: r.sha })
    }
    return r
  }

  // follow the GitHub Pages deploy for the last publish
  React.useEffect(() => {
    if (!deploy?.sha || deploy.status === 'completed') return
    const t = setInterval(async () => { const d = await repo.deploy(deploy.sha); if (d) setDeploy(d) }, 5000)
    return () => clearInterval(t)
  }, [deploy, repo])

  const discard = () => { if (loaded.current) { setContent(JSON.parse(JSON.stringify(loaded.current))); setMedia({}) } }
  const addMedia = (path: string, base64: string, url: string) => setMedia(m => ({ ...m, [path]: { base64, url } }))
  const preview = (path: string) => media[path]?.url || repo.preview(path)
  const listImages = async () => {
    const dirs = ['img', 'img/p', 'img/play', 'img/blog']
    const all = (await Promise.all(dirs.map(d => repo.list(d)))).flat().filter(e => e.type === 'file' && /\.(jpe?g|png|webp|gif|svg)$/i.test(e.name)).map(e => e.path)
    return [...new Set([...Object.keys(media), ...all])].filter(p => !/portrait-mask|portrait-original/.test(p))
  }

  // leaving with unpublished changes asks first
  React.useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (changes.length) { e.preventDefault(); e.returnValue = '' } }
    addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h)
  }, [changes.length])

  return <Ctx.Provider value={{ repo, content, loading, error, set, media, addMedia, preview, changes, publish, discard, reload, deploy, listImages }}>{children}</Ctx.Provider>
}
