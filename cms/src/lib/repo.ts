/* Where the site's content lives. Two backends share one interface:
   - GitHub: reads and commits through the GitHub REST API with a fine-grained token (the live CMS)
   - Local:  reads and writes the working copy through the dev server (npm run dev, ?local) */

export type FileChange = { path: string; base64?: string; delete?: boolean }
export type Loaded = { text: string; sha: string | null }
export type ListEntry = { name: string; path: string; type: 'file' | 'dir' }
export type DeployState = { status: 'queued' | 'in_progress' | 'completed' | 'unknown'; conclusion?: string | null; url?: string; sha?: string }

export interface Repo {
  kind: 'github' | 'local'
  label: string
  read(path: string): Promise<Loaded | null>
  list(dir: string): Promise<ListEntry[]>
  /** current blob sha of each path (null = missing), to spot edits made elsewhere since loading */
  shas(paths: string[]): Promise<Record<string, string | null>>
  commit(files: FileChange[], message: string): Promise<{ sha: string; url?: string }>
  deploy(sha?: string): Promise<DeployState | null>
  /** URL an image path from the repo can be previewed at */
  preview(path: string): string
  /** the signed-in GitHub token, for services that check it (the notes wall) */
  token?: string
}

const dec = new TextDecoder()
export const enc = new TextEncoder()
export function b64ToText(b64: string) {
  const bin = atob(b64.replace(/\s/g, ''))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return dec.decode(bytes)
}
export function bytesToB64(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
export const textToB64 = (t: string) => bytesToB64(enc.encode(t))

/* ---------- GitHub ---------- */
export type GitHubAuth = { token: string; owner: string; repo: string; branch: string; site: string }

export class GitHubRepo implements Repo {
  kind = 'github' as const
  label: string
  constructor(private a: GitHubAuth) { this.label = `${a.owner}/${a.repo}` }
  get token() { return this.a.token }

  private async api(path: string, init: RequestInit = {}) {
    const r = await fetch(`https://api.github.com/repos/${this.a.owner}/${this.a.repo}${path}`, {
      ...init,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.a.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
      cache: 'no-store',
    })
    if (r.status === 404) return null
    if (!r.ok) {
      let msg = `${r.status} ${r.statusText}`
      try { const j = await r.json(); if (j.message) msg = j.message } catch { /* keep status text */ }
      if (r.status === 401) msg = 'GitHub refused the token (it may be wrong or expired).'
      if (r.status === 403 && /permission|accessible/i.test(msg)) msg = 'The token can’t write to this repository. Give it “Contents: Read and write”.'
      throw new Error(msg)
    }
    return r.status === 204 ? {} : r.json()
  }

  /** checks the token and the repo before anything else */
  async verify() {
    const r = await this.api('')
    if (!r) throw new Error(`Repository ${this.label} not found, or the token can’t see it.`)
    if (r.permissions && !r.permissions.push) throw new Error('The token can read this repository but not write to it. Give it “Contents: Read and write”.')
    return r
  }

  async read(path: string): Promise<Loaded | null> {
    const r = await this.api(`/contents/${encodeURI(path)}?ref=${encodeURIComponent(this.a.branch)}`)
    if (!r || Array.isArray(r)) return null
    if (r.content === '' && r.size > 0) {
      // over 1 MB: the contents API leaves content empty; fetch the blob instead
      const b = await this.api(`/git/blobs/${r.sha}`)
      return { text: b64ToText(b.content), sha: r.sha }
    }
    return { text: b64ToText(r.content || ''), sha: r.sha }
  }

  async list(dir: string): Promise<ListEntry[]> {
    const r = await this.api(`/contents/${encodeURI(dir)}?ref=${encodeURIComponent(this.a.branch)}`)
    if (!r || !Array.isArray(r)) return []
    return r.map((e: { name: string; path: string; type: string }) => ({ name: e.name, path: e.path, type: e.type === 'dir' ? 'dir' : 'file' }))
  }

  async shas(paths: string[]) {
    const out: Record<string, string | null> = {}
    await Promise.all(paths.map(async p => {
      const r = await this.api(`/contents/${encodeURI(p)}?ref=${encodeURIComponent(this.a.branch)}`)
      out[p] = r && !Array.isArray(r) ? r.sha : null
    }))
    return out
  }

  /* one commit for any number of files: blobs → tree → commit → move the branch */
  async commit(files: FileChange[], message: string) {
    const ref = await this.api(`/git/ref/heads/${encodeURIComponent(this.a.branch)}`)
    const head = ref.object.sha
    const base = await this.api(`/git/commits/${head}`)
    const tree = await Promise.all(files.map(async f => {
      if (f.delete) return { path: f.path, mode: '100644', type: 'blob', sha: null }
      const blob = await this.api('/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.base64 || '', encoding: 'base64' }) })
      return { path: f.path, mode: '100644', type: 'blob', sha: blob.sha }
    }))
    const t = await this.api('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree }) })
    const c = await this.api('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [head] }) })
    await this.api(`/git/refs/heads/${encodeURIComponent(this.a.branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) })
    return { sha: c.sha as string, url: c.html_url as string }
  }

  async deploy(sha?: string): Promise<DeployState | null> {
    try {
      const r = await this.api(`/actions/runs?branch=${encodeURIComponent(this.a.branch)}&per_page=5`)
      const runs = (r?.workflow_runs || []) as { head_sha: string; status: string; conclusion: string | null; html_url: string }[]
      const run = sha ? runs.find(x => x.head_sha === sha) : runs[0]
      if (!run) return { status: 'queued', sha }
      return { status: (run.status as DeployState['status']) || 'unknown', conclusion: run.conclusion, url: run.html_url, sha: run.head_sha }
    } catch { return null } // token without Actions access: status is simply not shown
  }

  preview(path: string) { return this.a.site.replace(/\/?$/, '/') + path }
}

/* ---------- local working copy (dev server) ---------- */
export class LocalRepo implements Repo {
  kind = 'local' as const
  label = 'Local working copy'
  async read(path: string) {
    const r = await fetch(`/__local/file?path=${encodeURIComponent(path)}`, { cache: 'no-store' })
    if (r.status === 404) return null
    if (!r.ok) throw new Error(await r.text())
    return { text: await r.text(), sha: null }
  }
  async list(dir: string) {
    const r = await fetch(`/__local/list?dir=${encodeURIComponent(dir)}`, { cache: 'no-store' })
    return r.ok ? r.json() : []
  }
  async shas() { return {} }
  async commit(files: FileChange[]) {
    const r = await fetch('/__local/commit', { method: 'POST', body: JSON.stringify({ files }) })
    if (!r.ok) throw new Error(await r.text())
    return { sha: 'local' }
  }
  async deploy() { return null }
  preview(path: string) { return `/__local/file?path=${encodeURIComponent(path)}` }
}
