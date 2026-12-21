import * as React from 'react'
import { ImagePlus, Loader2, Search, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStore } from '@/lib/store'
import { prepareImage } from '@/lib/image'
import { slugify } from '@/lib/frontmatter'
import { cn } from '@/lib/utils'

/* uploads go into the repo as part of the next publish; returns the repo paths */
export function useUpload() {
  const { addMedia, media } = useStore()
  return async (files: FileList | File[], folder: string, prefix = '') => {
    const out: string[] = []
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('image/')) { toast.error(`${f.name} isn’t an image`); continue }
      const img = await prepareImage(f)
      const stem = slugify((prefix ? prefix + '-' : '') + f.name.replace(/\.[^.]+$/, '')) || 'image'
      let path = `${folder}/${stem}.${img.ext}`, n = 2
      while (media[path] || out.includes(path)) path = `${folder}/${stem}-${n++}.${img.ext}`
      addMedia(path, img.base64, img.url)
      out.push(path)
    }
    return out
  }
}

export function Thumb({ path, className, alt = '' }: { path: string; className?: string; alt?: string }) {
  const { preview } = useStore()
  const [bad, setBad] = React.useState(false)
  React.useEffect(() => setBad(false), [path])
  if (!path) return <div className={cn('bg-muted rounded-md', className)} />
  return bad
    ? <div className={cn('bg-muted text-muted-foreground grid place-items-center overflow-hidden rounded-md p-2 text-center text-[11px] break-all', className)}>{path.split('/').pop()}</div>
    : <img src={preview(path)} alt={alt} loading="lazy" className={cn('bg-muted rounded-md object-cover', className)} onError={() => setBad(true)} />
}

/* choose images already in the site, or upload new ones */
export function MediaPicker({ open, onOpenChange, onPick, folder, prefix, multiple = true, title = 'Add images' }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (paths: string[]) => void; folder: string; prefix?: string; multiple?: boolean; title?: string }) {
  const { listImages } = useStore()
  const upload = useUpload()
  const [all, setAll] = React.useState<string[] | null>(null)
  const [sel, setSel] = React.useState<string[]>([])
  const [q, setQ] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => { if (open) { setSel([]); setQ(''); setAll(null); listImages().then(setAll).catch(() => setAll([])) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = (all ?? []).filter(p => p.toLowerCase().includes(q.toLowerCase()))
  const toggle = (p: string) => setSel(s => s.includes(p) ? s.filter(x => x !== p) : multiple ? [...s, p] : [p])
  const doUpload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    try { const paths = await upload(files, folder, prefix); if (paths.length) { onPick(paths); onOpenChange(false); toast.success(`${paths.length} image${paths.length > 1 ? 's' : ''} added. They upload when you publish.`) } }
    finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Upload from your device (large photos are resized to 2400 px), or pick images already on the site.</DialogDescription>
        </DialogHeader>
        <div
          className="hover:border-primary/60 grid place-items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors"
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); doUpload(e.dataTransfer.files) }}
        >
          {busy ? <Loader2 className="text-muted-foreground size-6 animate-spin" /> : <Upload className="text-muted-foreground size-6" />}
          <p className="text-sm">Drop images here, or</p>
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}><ImagePlus />Choose from device</Button>
          <input ref={fileRef} type="file" accept="image/*" multiple={multiple} hidden onChange={e => doUpload(e.target.files)} />
        </div>
        <div className="relative"><Search className="text-muted-foreground absolute top-2.5 left-3 size-4" /><Input className="pl-9" placeholder="Search images on the site" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
          {all === null && <p className="text-muted-foreground col-span-full py-6 text-center text-sm">Loading images…</p>}
          {all && !shown.length && <p className="text-muted-foreground col-span-full py-6 text-center text-sm">No images match.</p>}
          {shown.map(p => (
            <button key={p} type="button" onClick={() => toggle(p)} className={cn('group relative overflow-hidden rounded-md border text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', sel.includes(p) && 'ring-primary ring-2')} aria-pressed={sel.includes(p)} title={p}>
              <Thumb path={p} className="aspect-square w-full" />
              <span className="bg-background/85 absolute inset-x-0 bottom-0 truncate px-1.5 py-0.5 text-[10px]">{p.split('/').pop()}</span>
              {sel.includes(p) && <span className="bg-primary text-primary-foreground absolute top-1 right-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold">{sel.indexOf(p) + 1}</span>}
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!sel.length} onClick={() => { onPick(sel); onOpenChange(false) }}>Use {sel.length || ''} selected</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* one image slot (thumbnail, poster) */
export function ImageSlot({ label, path, onChange, folder, prefix, hint }: { label: string; path: string | undefined; onChange: (p: string) => void; folder: string; prefix?: string; hint?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="grid content-start gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-3">
        <Thumb path={path || ''} className="h-20 w-28 border" />
        <div className="grid gap-1">
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}><ImagePlus />{path ? 'Change' : 'Choose'}</Button>
          {path && <span className="text-muted-foreground max-w-48 truncate font-mono text-[11px]">{path}</span>}
        </div>
      </div>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      <MediaPicker open={open} onOpenChange={setOpen} folder={folder} prefix={prefix} multiple={false} title={label} onPick={p => p[0] && onChange(p[0])} />
    </div>
  )
}
