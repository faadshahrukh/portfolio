import * as React from 'react'
import { Bold, Code, Columns2, Eye, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, PenLine, Quote } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { MediaPicker, useUpload } from '@/components/media'
import { useStore } from '@/lib/store'
import { md } from '@/lib/md'
import { cn } from '@/lib/utils'

export const words = (s: string) => (s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').match(/[\p{L}\p{N}’']+/gu) || []).length
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const mod = isMac ? '⌘' : 'Ctrl'
type Mode = 'write' | 'split' | 'preview'

/* Markdown with a toolbar, shortcuts, drag-and-drop images and a preview that uses the site's own rules.
   `big` is the long-form layout for blog posts: the text box grows with the writing and the toolbar stays in view. */
export function MarkdownEditor({ value, onChange, folder, prefix, label = 'Text', big = false }: { value: string; onChange: (v: string) => void; folder: string; prefix?: string; label?: string; big?: boolean }) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const { preview } = useStore()
  const upload = useUpload()
  const [pick, setPick] = React.useState(false)
  const [drag, setDrag] = React.useState(false)
  const [mode, setMode] = React.useState<Mode>(() => { try { return (localStorage.getItem('cms.mdmode') as Mode) || 'write' } catch { return 'write' } })
  const pickMode = (m: Mode) => { setMode(m); try { localStorage.setItem('cms.mdmode', m) } catch { /* ignore */ } }
  React.useLayoutEffect(() => { const t = ref.current; if (big && t) { t.style.height = '0'; t.style.height = Math.max(420, t.scrollHeight + 4) + 'px' } }, [value, big, mode])

  /* every edit keeps the caret (or selection) where the writer expects it */
  const edit = (s: number, e: number, text: string, selFrom: number, selTo: number) => {
    onChange(value.slice(0, s) + text + value.slice(e))
    requestAnimationFrame(() => { const t = ref.current; if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(selFrom, selTo) } })
  }
  const wrap = (before: string, after = before, ph = 'text') => {
    const t = ref.current!; const s = t.selectionStart, e = t.selectionEnd; const sel = value.slice(s, e) || ph
    edit(s, e, before + sel + after, s + before.length, s + before.length + sel.length)
  }
  const line = (prefix: string) => {
    const t = ref.current!; const s = value.lastIndexOf('\n', t.selectionStart - 1) + 1
    const cur = value.slice(s).match(/^(#{1,4} |> |- |\d+\. )/)?.[0] || ''
    const next = cur === prefix ? '' : prefix /* pressing the same button again removes it */
    const shift = next.length - cur.length
    edit(s, s + cur.length, next, t.selectionStart + shift, t.selectionEnd + shift)
  }
  const block = (text: string, selStart = 0, selLen = 0) => {
    const t = ref.current; const s = t ? t.selectionStart : value.length
    const pre = s && value[s - 1] !== '\n' ? '\n\n' : s && value[s - 2] !== '\n' ? '\n' : ''
    const ins = pre + text + '\n\n'
    edit(s, s, ins, s + pre.length + selStart, s + pre.length + selStart + selLen)
  }
  const figure = (path: string) => { const alt = 'Describe the image'; block(`![${alt}](${path} "Caption")`, 2, alt.length) }
  const tools: ([React.ReactNode, string, () => void, string?] | null)[] = [
    [<Heading2 />, 'Heading', () => line('## ')], [<Heading3 />, 'Small heading', () => line('### ')], null,
    [<Bold />, 'Bold', () => wrap('**'), `${mod}+B`], [<Italic />, 'Italic', () => wrap('*'), `${mod}+I`], [<Link2 />, 'Link', () => wrap('[', '](https://)', 'link text'), `${mod}+K`], [<Code />, 'Code', () => wrap('`')], null,
    [<List />, 'Bullet list', () => line('- ')], [<ListOrdered />, 'Numbered list', () => line('1. ')], [<Quote />, 'Pull quote', () => line('> ')], [<Minus />, 'Divider', () => block('---', 3)], null,
    [<ImagePlus />, 'Image with caption', () => setPick(true)],
  ]
  const keys = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.metaKey || e.ctrlKey)) return
    const k = e.key.toLowerCase()
    if (k === 'b') { e.preventDefault(); wrap('**') } else if (k === 'i') { e.preventDefault(); wrap('*') } else if (k === 'k') { e.preventDefault(); wrap('[', '](https://)', 'link text') }
  }
  const drop = async (files: FileList | null | undefined) => {
    const imgs = Array.from(files || []).filter(f => f.type.startsWith('image/'))
    if (!imgs.length) return false
    const paths = await upload(imgs, folder, prefix)
    paths.forEach(figure)
    if (paths.length) toast.success(`${paths.length} image${paths.length > 1 ? 's' : ''} added. Write a caption in the quotes.`)
    return true
  }
  const w = words(value)
  const html = md(value, preview)

  const writer = (
    <div className={cn('relative grid', drag && 'ring-primary rounded-md ring-2')}
      onDragOver={e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setDrag(true) } }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { setDrag(false); if (e.dataTransfer.files.length) { e.preventDefault(); drop(e.dataTransfer.files) } }}>
      <textarea ref={ref} aria-label={label} value={value} onChange={e => onChange(e.target.value)} onKeyDown={keys}
        onPaste={e => { if ([...e.clipboardData.files].some(f => f.type.startsWith('image/'))) { e.preventDefault(); drop(e.clipboardData.files) } }}
        placeholder={big ? 'Start writing. Leave a blank line between paragraphs. Drop or paste images straight in.' : undefined}
        className={cn('border-input placeholder:text-muted-foreground w-full rounded-md border bg-transparent px-4 py-3 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
          big ? 'resize-none overflow-hidden text-[15px] leading-[1.75]' : 'min-h-[360px] font-mono text-[13px] leading-relaxed')} />
      {drag && <div className="bg-primary/5 text-primary pointer-events-none absolute inset-0 grid place-items-center rounded-md text-sm font-medium">Drop to add the image</div>}
    </div>
  )
  const viewer = <div className={cn('prose-cms rounded-md border px-5 py-4', big ? 'prose-post min-h-[420px]' : 'min-h-[360px]')} dangerouslySetInnerHTML={{ __html: html || '<p class="text-muted-foreground">Nothing written yet.</p>' }} />

  return (
    <div className="grid gap-2">
      <div className={cn('bg-background/95 z-[5] flex flex-wrap items-center justify-between gap-2 rounded-lg border p-1 backdrop-blur', big && 'sticky top-[110px] lg:top-[58px]')}>
        <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Formatting">
          {tools.map((t, i) => t ? (
            <Tooltip key={t[1]}><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" className="size-8" onClick={t[2]} aria-label={t[1]} disabled={mode === 'preview'}>{t[0]}</Button></TooltipTrigger><TooltipContent>{t[1]}{t[3] && <span className="ml-2 opacity-70">{t[3]}</span>}</TooltipContent></Tooltip>
          ) : <span key={i} className="bg-border mx-1 h-5 w-px" aria-hidden />)}
        </div>
        <div className="bg-muted flex rounded-md p-0.5" role="radiogroup" aria-label="View">
          {([['write', 'Write', PenLine], ['split', 'Side by side', Columns2], ['preview', 'Preview', Eye]] as const).map(([m, l, I]) => (
            <Tooltip key={m}><TooltipTrigger asChild>
              <button type="button" role="radio" aria-checked={mode === m} aria-label={l} onClick={() => pickMode(m)}
                className={cn('flex h-7 items-center gap-1.5 rounded px-2 text-xs transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', m === 'split' && 'hidden md:flex', mode === m ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground')}>
                <I className="size-3.5" /><span className="hidden sm:inline">{m === 'split' ? 'Split' : l}</span>
              </button>
            </TooltipTrigger><TooltipContent>{l}</TooltipContent></Tooltip>
          ))}
        </div>
      </div>

      {mode === 'write' && writer}
      {mode === 'preview' && viewer}
      {mode === 'split' && <div className="grid gap-3 md:grid-cols-2"><div className="min-w-0">{writer}</div><div className="min-w-0">{viewer}</div></div>}

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="tabular-nums">{w} word{w === 1 ? '' : 's'} · {Math.max(1, Math.round(w / 220))} min read</span>
        <details className="group">
          <summary className="hover:text-foreground cursor-pointer list-none">Formatting help</summary>
          <div className="bg-popover text-popover-foreground mt-2 grid max-w-md gap-1 rounded-md border p-3 font-mono text-[12px] leading-relaxed">
            <span>## Heading · ### Small heading</span>
            <span>**bold** · *italic* · [link](https://…)</span>
            <span>- bullet · 1. numbered · &gt; pull quote · --- divider</span>
            <span>![alt text](img/… "caption") on its own line = image with caption</span>
            <span className="font-sans">Leave a blank line between paragraphs. Drop or paste images into the text.</span>
          </div>
        </details>
      </div>
      <MediaPicker open={pick} onOpenChange={setPick} folder={folder} prefix={prefix} title="Insert image" multiple={false} onPick={p => p[0] && figure(p[0])} />
    </div>
  )
}
