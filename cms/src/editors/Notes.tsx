import * as React from 'react'
import { Loader2, RefreshCw, Trash2, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { TextField } from '@/components/fields'
import { useStore } from '@/lib/store'

type Ink = { c: string; w: number; d: string }
type Note = { id: string; kind: 'text' | 'draw'; body: string | Ink[]; name: string; color: string; created: number; sender: string }
const PAPER: Record<string, string> = { y: '#fdf0a6', b: '#d8e4ff', p: '#ffd9e2', g: '#d5f1db' }
const INK: Record<string, string> = { k: '#24303d', a: '#0044ff', r: '#e5484d' }

export function NotesEditor() {
  const { repo, content, set } = useStore()
  const api = String(content!.config.notesApi || '').replace(/\/+$/, '')
  const [notes, setNotes] = React.useState<Note[] | null>(null)
  const [err, setErr] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [confirm, setConfirm] = React.useState<string | null>(null)

  const call = React.useCallback(async (path: string, method = 'GET') => {
    const r = await fetch(api + path, { method, headers: { Authorization: `Bearer ${repo.token}` } })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `The notes server answered ${r.status}.`)
    return j
  }, [api, repo])
  const load = React.useCallback(async () => {
    if (!api || !repo.token) return
    setBusy(true); setErr('')
    try { setNotes((await call('/admin/notes')).notes) } catch (e) { setErr(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }, [api, repo, call])
  React.useEffect(() => { load() }, [load])

  const remove = async (id: string) => {
    try { await call(`/admin/notes/${encodeURIComponent(id)}`, 'DELETE'); setNotes(ns => ns!.filter(n => n.id !== id)); toast.success('Note removed from the wall') } catch (e) { toast.error(e instanceof Error ? e.message : String(e)) }
  }
  const removeSender = async (s: string) => {
    try { const j = await call(`/admin/notes?sender=${s}`, 'DELETE'); setNotes(ns => ns!.filter(n => n.sender !== s)); setConfirm(null); toast.success(`Removed ${j.removed} note${j.removed === 1 ? '' : 's'} from that sender`) } catch (e) { toast.error(e instanceof Error ? e.message : String(e)) }
  }
  const count = (s: string) => notes?.filter(n => n.sender === s).length || 0

  return (
    <div className="grid gap-5">
      <TextField label="Notes server address" value={String(content!.config.notesApi || '')} onChange={v => set('config', old => ({ ...old, notesApi: v.trim() }))}
        placeholder="https://portfolio-notes.your-name.workers.dev"
        hint="Filled in for you when the “Notes API” GitHub Action deploys the server. Change it only if you move the server, then Publish." />
      {!api ? <p className="text-muted-foreground text-sm">The wall isn’t connected yet. Once the notes server is deployed (see the README, “Notes wall”), its notes show up here.</p>
        : !repo.token ? <p className="text-muted-foreground text-sm">Moderation works in the live CMS, signed in with GitHub. The local working copy can’t sign in to the notes server.</p>
        : <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">{notes ? `${notes.length} note${notes.length === 1 ? '' : 's'} on the wall, newest first. Removing one takes it off the site straight away; there’s no undo.` : busy ? 'Loading…' : ''}</p>
            <Button size="sm" variant="outline" onClick={load} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <RefreshCw />}Refresh</Button>
          </div>
          {err && <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">{err}</p>}
          {notes && !notes.length && <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">No notes yet.</p>}
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {notes?.map(n => (
              <li key={n.id} className="bg-card grid gap-3 rounded-xl border p-3">
                <div className="aspect-square overflow-hidden rounded-sm p-4 text-[#24303d]" style={{ background: PAPER[n.color] || PAPER.y }}>
                  {n.kind === 'draw'
                    ? <svg viewBox="0 0 360 360" className="size-full" aria-label="Drawing">{(n.body as Ink[]).map((s, i) => <path key={i} d={s.d} stroke={INK[s.c] || INK.k} strokeWidth={s.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</svg>
                    : <p className="text-lg leading-snug break-words whitespace-pre-wrap" style={{ fontFamily: 'Caveat, cursive' }}>{n.body as string}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium">{n.name || 'Anonymous'}</span>
                  <span className="text-muted-foreground">{new Date(n.created).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  <Badge variant="secondary" className="font-mono" title="Same code = same sender (network)">#{n.sender}{count(n.sender) > 1 ? ` · ${count(n.sender)}` : ''}</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="hover:text-destructive" onClick={() => remove(n.id)}><Trash2 />Remove</Button>
                  {count(n.sender) > 1 && (confirm === n.sender
                    ? <Button size="sm" variant="destructive" onClick={() => removeSender(n.sender)}>Remove all {count(n.sender)}?</Button>
                    : <Button size="sm" variant="ghost" onClick={() => setConfirm(n.sender)}><UserX />All from sender</Button>)}
                </div>
              </li>
            ))}
          </ol>
        </>}
    </div>
  )
}
