import * as React from 'react'
import { ArrowDown, ArrowUp, ExternalLink, FilePlus2, Film, ImagePlus, Plus, Trash2, Video } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Field, Section, TextField, move } from '@/components/fields'
import { MediaPicker, Thumb, ImageSlot } from '@/components/media'
import { MarkdownEditor } from '@/components/markdown'
import { useStore } from '@/lib/store'
import type { PlayItem, Post } from '@/lib/types'
import { slugify, today } from '@/lib/frontmatter'
import { cn } from '@/lib/utils'

/* ---------- Playground ---------- */
const SIZES: Record<PlayItem['s'], string> = { s: 'Square', w: 'Wide', t: 'Tall', b: 'Big' }

export function PlaygroundEditor() {
  const { content, set } = useStore()
  const items = content!.play
  const [pick, setPick] = React.useState(false)
  const [vimeo, setVimeo] = React.useState(false)
  const upd = (i: number, v: Partial<PlayItem>) => set('play', xs => xs.map((x, j) => j === i ? { ...x, ...v } as PlayItem : x))
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">{items.length} items. Stills, silent MP4 loops (under 5 MB) and Vimeo videos. Order here is the order on the page.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setVimeo(true)}><Film />Add Vimeo</Button>
          <Button size="sm" onClick={() => setPick(true)}><ImagePlus />Add images</Button>
        </div>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((it, i) => (
          <li key={i} className="bg-card grid gap-3 rounded-xl border p-3">
            <div className="relative">
              <Thumb path={it.k === 'img' ? it.src || '' : it.poster || ''} className="aspect-video w-full" />
              <Badge variant="secondary" className="absolute top-2 left-2">{it.k === 'img' ? 'Still' : it.k === 'video' ? 'MP4 loop' : 'Vimeo'} · {String(i + 1).padStart(2, '0')}</Badge>
            </div>
            <TextField label="Caption" value={it.t} onChange={v => upd(i, { t: v })} placeholder="Project — what it shows" />
            <div className="grid grid-cols-[1fr_auto] items-end gap-2">
              <Field label="Tile size">{id => (
                <Select value={it.s} onValueChange={v => upd(i, { s: v as PlayItem['s'] })}>
                  <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(SIZES).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                </Select>
              )}</Field>
              <div className="flex">
                <Button variant="ghost" size="icon" disabled={i === 0} onClick={() => set('play', xs => move(xs, i, -1))} aria-label="Move earlier"><ArrowUp /></Button>
                <Button variant="ghost" size="icon" disabled={i === items.length - 1} onClick={() => set('play', xs => move(xs, i, 1))} aria-label="Move later"><ArrowDown /></Button>
                <Button variant="ghost" size="icon" className="hover:text-destructive" onClick={() => set('play', xs => xs.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 /></Button>
              </div>
            </div>
            {it.k === 'vimeo' && <ImageSlot label="Poster image" path={it.poster} folder="img/play" onChange={poster => upd(i, { poster })} />}
            {it.k === 'video' && <TextField label="MP4 file path" value={it.src} onChange={v => upd(i, { src: v })} hint="Upload the clip to img/play/ on GitHub, then put its path here." />}
          </li>
        ))}
      </ol>
      <MediaPicker open={pick} onOpenChange={setPick} folder="img/play" onPick={ps => set('play', xs => [...xs, ...ps.map(src => ({ k: 'img' as const, src, t: '', s: 's' as const }))])} />
      <VimeoDialog open={vimeo} onOpenChange={setVimeo} onAdd={(id, hash) => set('play', xs => [...xs, { k: 'vimeo', id, ...(hash ? { hash } : {}), poster: '', t: '', s: 'b' }])} />
      <Button variant="outline" size="sm" className="w-fit" onClick={() => set('play', xs => [...xs, { k: 'video', src: 'img/play/', poster: '', t: '', s: 'w' }])}><Video />Add MP4 loop</Button>
    </div>
  )
}

function VimeoDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (o: boolean) => void; onAdd: (id: string, hash?: string) => void }) {
  const [url, setUrl] = React.useState('')
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+)|.*[?&]h=([0-9a-f]+))?/i)
  return (
    <Dialog open={open} onOpenChange={o => { onOpenChange(o); if (!o) setUrl('') }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add a Vimeo video</DialogTitle><DialogDescription>Paste the video’s link, including the private part after the number if it has one.</DialogDescription></DialogHeader>
        <Input autoFocus placeholder="https://vimeo.com/1094800300/59ef4166a6" value={url} onChange={e => setUrl(e.target.value)} aria-invalid={!!url && !m} />
        {url && !m && <p className="text-destructive text-sm">That doesn’t look like a Vimeo video link.</p>}
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!m} onClick={() => { onAdd(m![1], m![2] || m![3]); onOpenChange(false); setUrl('') }}>Add video</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Blog ---------- */
export function BlogEditor({ siteUrl }: { siteUrl: string }) {
  const { content, set } = useStore()
  const posts = content!.posts
  const [sel, setSel] = React.useState<string | null>(posts[0]?.slug ?? null)
  const [creating, setCreating] = React.useState(false)
  const [del, setDel] = React.useState(false)
  const p = posts.find(x => x.slug === sel)
  const upd = (v: Partial<Post>) => set('posts', ps => ps.map(x => x.slug === sel ? { ...x, ...v } : x))
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="grid content-start gap-3">
        <div className="flex items-center justify-between"><p className="text-muted-foreground text-sm">{posts.length} post{posts.length === 1 ? '' : 's'}</p><Button size="sm" onClick={() => setCreating(true)}><FilePlus2 />New post</Button></div>
        {posts.length ? (
          <ul className="grid gap-1.5">
            {posts.map(x => (
              <li key={x.slug}>
                <button type="button" onClick={() => setSel(x.slug)} className={cn('grid w-full gap-0.5 rounded-lg border p-3 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', x.slug === sel ? 'border-primary bg-primary/5' : 'hover:bg-accent')}>
                  <span className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{x.title || 'Untitled'}</span>{x.draft && <Badge variant="outline">Draft</Badge>}</span>
                  <span className="text-muted-foreground text-xs">{x.date || 'No date'}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <div className="text-muted-foreground rounded-lg border border-dashed p-5 text-sm">No posts yet. The blog page says “first one coming soon” until you publish one.</div>}
      </aside>
      {p ? (
        <div className="grid min-w-0 content-start gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <a className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm" href={`${siteUrl}blog/${p.slug}/`} target="_blank" rel="noreferrer">/blog/{p.slug}/ <ExternalLink className="size-3.5" /></a>
            <Button variant="outline" size="sm" className="text-destructive" onClick={() => setDel(true)}><Trash2 />Delete post</Button>
          </div>
          <Section title="Post">
            <TextField label="Title" value={p.title} onChange={v => upd({ title: v })} />
            <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
              <Field label="Date">{id => <Input id={id} type="date" value={p.date} onChange={e => upd({ date: e.target.value })} />}</Field>
              <div className="flex items-center gap-3 sm:pt-6"><Switch id="draft" checked={p.draft} onCheckedChange={v => upd({ draft: v })} /><Label htmlFor="draft">Draft (hidden from the site)</Label></div>
            </div>
            <TextField label="Summary" multiline rows={2} value={p.summary} onChange={v => upd({ summary: v })} hint="One sentence for the blog list and link previews." />
            <TextField label="Topic" value={p.extra.tag || ''} onChange={v => upd({ extra: { ...p.extra, tag: v } })} hint="Optional, e.g. Product design. Shown next to the reading time." />
          </Section>
          <Section title="Cover image">
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
              <ImageSlot label="Image" path={p.extra.cover} folder="img/blog" prefix={p.slug} onChange={v => upd({ extra: { ...p.extra, cover: v } })} hint="Shown at the top of the post and on the home page." />
              <div className="grid content-start gap-4">
                <TextField label="Caption" value={p.extra.coverCaption || ''} onChange={v => upd({ extra: { ...p.extra, coverCaption: v } })} />
                <TextField label="Alt text" value={p.extra.coverAlt || ''} onChange={v => upd({ extra: { ...p.extra, coverAlt: v } })} hint="What the image shows, for screen readers." />
              </div>
            </div>
          </Section>
          <MarkdownEditor label="Post" value={p.body} onChange={v => upd({ body: v })} folder="img/blog" />
          <AlertDialog open={del} onOpenChange={setDel}>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Delete “{p.title || p.slug}”?</AlertDialogTitle><AlertDialogDescription>The post is removed from the site when you publish. Until then, “Discard changes” brings it back. To hide it without deleting, turn on Draft instead.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => { set('posts', ps => ps.filter(x => x.slug !== p.slug)); setSel(posts.find(x => x.slug !== p.slug)?.slug ?? null) }}>Delete</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : <div />}
      <NewPost open={creating} onOpenChange={setCreating} taken={posts.map(x => x.slug)} onCreate={(title, slug) => { set('posts', ps => [{ slug, title, date: today(), summary: '', draft: true, body: '', extra: {} }, ...ps]); setSel(slug) }} />
    </div>
  )
}

function NewPost({ open, onOpenChange, taken, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; taken: string[]; onCreate: (title: string, slug: string) => void }) {
  const [title, setTitle] = React.useState('')
  const [slug, setSlug] = React.useState('')
  const [touched, setTouched] = React.useState(false)
  const s = touched ? slug : slugify(title)
  const clash = taken.includes(s)
  React.useEffect(() => { if (open) { setTitle(''); setSlug(''); setTouched(false) } }, [open])
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>New post</DialogTitle><DialogDescription>It starts as a draft, so nothing shows on the site until you turn Draft off and publish.</DialogDescription></DialogHeader>
        <TextField label="Title" value={title} onChange={setTitle} placeholder="What I learned building four design systems" />
        <Field label="Address" hint={clash ? <span className="text-destructive">A post already uses this address.</span> : undefined}>
          {id => <div className="flex"><span className="bg-muted text-muted-foreground inline-flex items-center rounded-l-md border border-r-0 px-2.5 text-sm">/blog/</span><Input id={id} className="rounded-l-none" value={s} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)) }} /></div>}
        </Field>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!title.trim() || !s || clash} onClick={() => { onCreate(title.trim(), s); onOpenChange(false); toast.success('Draft created') }}><Plus />Create draft</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Now ---------- */
export function NowEditor() {
  const { content, set } = useStore()
  const now = content!.now
  if (!now) return (
    <div className="grid max-w-xl gap-3 rounded-xl border border-dashed p-8">
      <h3 className="font-semibold">The Now page is empty</h3>
      <p className="text-muted-foreground text-sm">A short update on what you’re working on and learning this month. The page shows “not written yet” until you add one.</p>
      <Button className="w-fit" onClick={() => set('now', { updated: today(), body: '## Working on\n\n- \n\n## Learning\n\n- \n' })}><Plus />Write the Now page</Button>
    </div>
  )
  return (
    <div className="grid gap-5">
      <Section title="Now" description="Update it by hand every month or so." actions={<Button size="sm" variant="outline" onClick={() => set('now', { ...now, updated: today() })}>Set date to today</Button>}>
        <Field label="Last updated" hint="Shown under the page title.">{id => <Input id={id} type="date" className="w-fit" value={now.updated} onChange={e => set('now', { ...now, updated: e.target.value })} />}</Field>
      </Section>
      <MarkdownEditor label="Page" value={now.body} onChange={body => set('now', { ...now, body })} folder="img/blog" />
    </div>
  )
}
