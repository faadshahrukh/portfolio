import * as React from 'react'
import { ArrowDown, ArrowUp, ExternalLink, FilePlus2, Film, ImagePlus, Plus, Trash2, Video, Gamepad2 } from 'lucide-react'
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
        <p className="text-muted-foreground text-sm">{items.length} items. Games and experiments show first as playable cards; stills, silent MP4 loops (under 5 MB) and Vimeo videos follow in the gallery. Order here is the order on the page.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => set('play', xs => [{ k: 'play', tag: 'Game', t: '', d: '', src: '', poster: '', s: 'w' }, ...xs])}><Gamepad2 />Add game or experiment</Button>
          <Button size="sm" variant="outline" onClick={() => setVimeo(true)}><Film />Add Vimeo</Button>
          <Button size="sm" onClick={() => setPick(true)}><ImagePlus />Add images</Button>
        </div>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((it, i) => (
          <li key={i} className="bg-card grid gap-3 rounded-xl border p-3">
            <div className="relative">
              <Thumb path={it.k === 'img' ? it.src || '' : it.poster || ''} className="aspect-video w-full" />
              <Badge variant="secondary" className="absolute top-2 left-2">{it.k === 'play' ? (it.tag || 'Experiment') : it.k === 'img' ? 'Still' : it.k === 'video' ? 'MP4 loop' : 'Vimeo'} · {String(i + 1).padStart(2, '0')}</Badge>
            </div>
            <TextField label={it.k === 'play' ? 'Title' : 'Caption'} value={it.t} onChange={v => upd(i, { t: v })} placeholder={it.k === 'play' ? 'Bit Catch' : 'Project — what it shows'} />
            {it.k === 'play' && <>
              <TextField label="Short description" multiline rows={2} value={it.d || ''} onChange={v => upd(i, { d: v })} placeholder="What it is and how to play, in a sentence or two." />
              <Field label="Kind">{id => (
                <Select value={/game/i.test(it.tag || '') ? 'Game' : 'Experiment'} onValueChange={v => upd(i, { tag: v })}>
                  <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="Game">Game</SelectItem><SelectItem value="Experiment">Experiment</SelectItem></SelectContent>
                </Select>
              )}</Field>
              <TextField label="Where it lives" value={it.src || ''} onChange={v => upd(i, { src: v })} hint="A link (https://…, e.g. CodePen or itch.io embed) or a folder in the site, like lab/play/my-game/ with an index.html inside." />
              <ImageSlot label="Cover image" path={it.poster} folder="img/play" onChange={poster => upd(i, { poster })} />
            </>}
            <div className="grid grid-cols-[1fr_auto] items-end gap-2">
              {it.k !== 'play' && <Field label="Tile size">{id => (
                <Select value={it.s} onValueChange={v => upd(i, { s: v as PlayItem['s'] })}>
                  <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(SIZES).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                </Select>
              )}</Field>}
              {it.k === 'play' && <span />}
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
