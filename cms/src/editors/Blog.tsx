import * as React from 'react'
import { ArrowLeft, Check, Circle, Copy, ExternalLink, FilePlus2, FileText, ImageIcon, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Field, TextField } from '@/components/fields'
import { ImageSlot, Thumb } from '@/components/media'
import { MarkdownEditor, words } from '@/components/markdown'
import { useStore } from '@/lib/store'
import { slugify, today } from '@/lib/frontmatter'
import type { Post } from '@/lib/types'
import { cn } from '@/lib/utils'

const nice = (d: string) => { const t = new Date(d + 'T00:00:00Z'); return isNaN(+t) ? d || 'No date' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) }
const mins = (b: string) => Math.max(1, Math.round(words(b) / 220))
type Filter = 'all' | 'live' | 'draft'

/* Blog: a list of posts to pick from, then a focused editor with the writing on the left and the post's settings on the right */
export function BlogEditor({ siteUrl }: { siteUrl: string }) {
  const { content, set, changes } = useStore()
  const posts = content!.posts
  const [sel, setSel] = React.useState<string | null>(null)
  const [creating, setCreating] = React.useState(false)
  const edited = (slug: string) => changes.some(c => c.path === `_src/posts/${slug}.md`)
  const p = posts.find(x => x.slug === sel)
  React.useEffect(() => { scrollTo({ top: 0 }) }, [sel])
  return (
    <>
      {p
        ? <PostEditor key={p.slug} p={p} siteUrl={siteUrl} edited={edited(p.slug)} topics={[...new Set(posts.map(x => x.extra.tag).filter(Boolean))] as string[]}
            onBack={() => setSel(null)} onDelete={() => { set('posts', ps => ps.filter(x => x.slug !== p.slug)); setSel(null); toast('Post deleted. It leaves the site when you publish.') }} />
        : <PostList posts={posts} edited={edited} onOpen={setSel} onNew={() => setCreating(true)} />}
      <NewPost open={creating} onOpenChange={setCreating} taken={posts.map(x => x.slug)}
        onCreate={(title, slug) => { set('posts', ps => [{ slug, title, date: today(), summary: '', draft: true, body: '', extra: {} }, ...ps]); setSel(slug) }} />
    </>
  )
}

function PostList({ posts, edited, onOpen, onNew }: { posts: Post[]; edited: (s: string) => boolean; onOpen: (s: string) => void; onNew: () => void }) {
  const [q, setQ] = React.useState('')
  const [f, setF] = React.useState<Filter>('all')
  const count = { all: posts.length, live: posts.filter(p => !p.draft).length, draft: posts.filter(p => p.draft).length }
  const shown = posts
    .filter(p => f === 'all' || (f === 'draft' ? p.draft : !p.draft))
    .filter(p => !q || (p.title + ' ' + p.summary + ' ' + (p.extra.tag || '')).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="bg-muted inline-flex rounded-lg p-1" role="tablist" aria-label="Show posts">
          {([['all', 'All'], ['live', 'Published'], ['draft', 'Drafts']] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={f === k} onClick={() => setF(k)}
              className={cn('h-8 rounded-md px-3 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', f === k ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground')}>
              {l} <span className="text-muted-foreground ml-1 tabular-nums">{count[k]}</span>
            </button>
          ))}
        </div>
        <div className="relative min-w-48 flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search posts" aria-label="Search posts" className="pl-9" />
        </div>
        <Button onClick={onNew}><FilePlus2 />New post</Button>
      </div>

      {shown.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {shown.map(p => (
            <li key={p.slug}>
              <button type="button" onClick={() => onOpen(p.slug)}
                className="hover:bg-accent/60 grid w-full grid-cols-[88px_minmax(0,1fr)] gap-4 p-3 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center">
                {p.extra.cover ? <Thumb path={p.extra.cover} className="aspect-[4/3] w-full border" />
                  : <div className="bg-muted text-muted-foreground grid aspect-[4/3] w-full place-items-center rounded-md"><FileText className="size-5" /></div>}
                <div className="grid min-w-0 gap-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="line-clamp-2 font-medium sm:line-clamp-1">{p.title || 'Untitled'}</span>
                    {edited(p.slug) && <span className="bg-primary size-2 shrink-0 rounded-full" title="Unpublished changes" />}
                  </span>
                  {p.summary && <span className="text-muted-foreground line-clamp-2 text-sm">{p.summary}</span>}
                  <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs sm:hidden">{nice(p.date)} · {mins(p.body)} min read</span>
                </div>
                <div className="col-start-2 flex items-center gap-3 sm:col-start-auto">
                  <span className="text-muted-foreground hidden text-right text-xs sm:block">{nice(p.date)}<br />{mins(p.body)} min read</span>
                  {p.draft ? <Badge variant="outline">Draft</Badge> : <Badge className="bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">Published</Badge>}
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-muted-foreground grid place-items-center gap-3 rounded-xl border border-dashed p-10 text-center text-sm">
          <FileText className="size-6" />
          {posts.length ? 'No posts match.' : 'No posts yet. Write your first one.'}
          {!posts.length && <Button size="sm" onClick={onNew}><FilePlus2 />New post</Button>}
        </div>
      )}
      <p className="text-muted-foreground text-xs">A blue dot means the post has changes that aren’t on the site yet. Publish (top right) to send them.</p>
    </div>
  )
}

/* grows with its text, so the title and summary read like the post itself */
function Grow({ value, onChange, className, ...rest }: Omit<React.ComponentProps<'textarea'>, 'onChange'> & { value: string; onChange: (v: string) => void }) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  React.useLayoutEffect(() => { const t = ref.current; if (t) { t.style.height = '0'; t.style.height = t.scrollHeight + 'px' } }, [value])
  return <textarea ref={ref} rows={1} value={value} onChange={e => onChange(e.target.value.replace(/\n/g, ' '))} className={cn('w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground/60', className)} {...rest} />
}

function PostEditor({ p, siteUrl, edited, topics, onBack, onDelete }: { p: Post; siteUrl: string; edited: boolean; topics: string[]; onBack: () => void; onDelete: () => void }) {
  const { set } = useStore()
  const [del, setDel] = React.useState(false)
  const upd = (v: Partial<Post>) => set('posts', ps => ps.map(x => x.slug === p.slug ? { ...x, ...v } : x))
  const ext = (k: string, v: string) => upd({ extra: { ...p.extra, [k]: v } })
  const link = `${siteUrl}blog/${p.slug}/`
  const w = words(p.body)
  const checks: [boolean, string][] = [
    [!!p.title.trim(), 'Title'],
    [!!p.summary.trim(), 'Summary for the blog list'],
    [!!p.extra.cover, 'Cover image'],
    [!p.extra.cover || !!p.extra.coverAlt?.trim(), 'Cover alt text'],
    [w >= 150, `At least 150 words (${w} now)`],
  ]
  const ready = checks.every(c => c[0])
  const settings = (<>
          <Panel title="Status">
            <div className="bg-muted grid grid-cols-2 rounded-lg p-1" role="radiogroup" aria-label="Status">
              {([[true, 'Draft'], [false, 'Published']] as const).map(([d, l]) => (
                <button key={l} type="button" role="radio" aria-checked={p.draft === d} onClick={() => upd({ draft: d })}
                  className={cn('h-8 rounded-md text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', p.draft === d ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground')}>{l}</button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">{p.draft ? 'Hidden from the site.' : 'Shows on the site after you publish.'}</p>
            <Field label="Date">{id => <Input id={id} type="date" value={p.date} onChange={e => upd({ date: e.target.value })} />}</Field>
            <Field label="Topic" hint="Shown beside the reading time.">{id => <>
              <Input id={id} list="topics" value={p.extra.tag || ''} onChange={e => ext('tag', e.target.value)} placeholder="e.g. Product design" />
              <datalist id="topics">{topics.map(t => <option key={t} value={t} />)}</datalist></>}
            </Field>
            <div className="grid gap-1.5">
              <Label>Address</Label>
              <div className="flex items-center gap-1">
                <a className="text-muted-foreground hover:text-foreground min-w-0 flex-1 truncate text-sm" href={link} target="_blank" rel="noreferrer">/blog/{p.slug}/</a>
                <Button variant="ghost" size="icon" className="size-8" aria-label="Copy link" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied'))}><Copy /></Button>
                <Button variant="ghost" size="icon" className="size-8" asChild><a href={link} target="_blank" rel="noreferrer" aria-label="Open on the site"><ExternalLink /></a></Button>
              </div>
            </div>
          </Panel>

          <Panel title="Cover image" icon={<ImageIcon className="size-4" />}>
            <ImageSlot label="Image" path={p.extra.cover} folder="img/blog" prefix={p.slug} onChange={v => ext('cover', v)} hint="Top of the post, the blog list and the home page." />
            <TextField label="Caption" value={p.extra.coverCaption || ''} onChange={v => ext('coverCaption', v)} />
            <TextField label="Alt text" value={p.extra.coverAlt || ''} onChange={v => ext('coverAlt', v)} hint="What the image shows, for people using screen readers." />
          </Panel>

          <Panel title={ready ? 'Ready to publish' : 'Before you publish'}>
            <ul className="grid gap-1.5 text-sm">
              {checks.map(([ok, l]) => <li key={l} className={cn('flex items-center gap-2', ok ? 'text-muted-foreground' : '')}>{ok ? <Check className="size-4 text-emerald-600" /> : <Circle className="text-muted-foreground size-4" />}{l}</li>)}
            </ul>
          </Panel>

          <Button variant="ghost" className="text-destructive hover:text-destructive justify-start" onClick={() => setDel(true)}><Trash2 />Delete post</Button>
</>)
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}><ArrowLeft />All posts</Button>
        <div className="flex items-center gap-2 text-sm">
          {edited && <span className="text-muted-foreground flex items-center gap-1.5"><span className="bg-primary size-2 rounded-full" />Unpublished changes</span>}
          {p.draft ? <Badge variant="outline">Draft</Badge> : <Badge className="bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">Published</Badge>}
        </div>
      </div>

      {/* narrower screens: the settings fold into one panel above the writing */}
      <details className="group bg-card rounded-xl border xl:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold">Post settings
          <span className="text-muted-foreground text-xs font-normal">{p.draft ? 'Draft' : 'Published'} · {nice(p.date)}{ready ? ' · ready' : ''} <span className="ml-1 inline-block transition-transform group-open:rotate-180">▾</span></span></summary>
        <div className="grid gap-4 p-4 pt-0">{settings}</div>
      </details>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-5">
          <div className="grid gap-2">
            <Grow aria-label="Title" value={p.title} onChange={v => upd({ title: v })} placeholder="Post title" className="font-serif text-3xl leading-tight font-normal tracking-tight sm:text-4xl" style={{ fontFamily: 'Georgia, "Libre Baskerville", serif' }} />
            <Grow aria-label="Summary" value={p.summary} onChange={v => upd({ summary: v })} placeholder="One or two sentences that sum the post up. Shown on the blog list, the home page and link previews." className="text-muted-foreground text-lg leading-relaxed" />
          </div>
          <MarkdownEditor label="Post" value={p.body} onChange={v => upd({ body: v })} folder="img/blog" prefix={p.slug} big />
        </div>

        <aside className="hidden gap-4 xl:sticky xl:top-20 xl:grid xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto xl:pb-2">{settings}</aside>
      </div>

      <AlertDialog open={del} onOpenChange={setDel}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete “{p.title || p.slug}”?</AlertDialogTitle><AlertDialogDescription>It’s removed from the site when you publish. Until then, “Discard” brings it back. To hide it without deleting, set it to Draft.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={onDelete}>Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Panel({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return <section className="bg-card grid gap-3 rounded-xl border p-4"><h2 className="flex items-center gap-2 text-sm font-semibold">{icon}{title}</h2>{children}</section>
}

function NewPost({ open, onOpenChange, taken, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; taken: string[]; onCreate: (title: string, slug: string) => void }) {
  const [title, setTitle] = React.useState('')
  const [slug, setSlug] = React.useState('')
  const [touched, setTouched] = React.useState(false)
  const s = touched ? slug : slugify(title)
  const clash = taken.includes(s)
  React.useEffect(() => { if (open) { setTitle(''); setSlug(''); setTouched(false) } }, [open])
  const go = (e: React.FormEvent) => { e.preventDefault(); if (!title.trim() || !s || clash) return; onCreate(title.trim(), s); onOpenChange(false) }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={go} className="grid gap-4">
          <DialogHeader><DialogTitle>New post</DialogTitle><DialogDescription>It starts as a draft, so nothing shows on the site until you set it to Published and publish.</DialogDescription></DialogHeader>
          <TextField label="Title" value={title} onChange={setTitle} placeholder="What I learned building four design systems" />
          <Field label="Address" hint={clash ? <span className="text-destructive">A post already uses this address.</span> : 'Made from the title. Change it now if you like; it’s fixed once published.'}>
            {id => <div className="flex items-center gap-1"><span className="text-muted-foreground text-sm">/blog/</span><Input id={id} value={s} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)) }} aria-invalid={clash} /></div>}
          </Field>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!title.trim() || !s || clash}>Create draft</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
