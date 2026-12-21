import * as React from 'react'
import { Bold, Code, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { MediaPicker } from '@/components/media'
import { useStore } from '@/lib/store'
import { md } from '@/lib/md'

/* Markdown with a small toolbar and a preview that uses the site's own rules */
export function MarkdownEditor({ value, onChange, folder, label = 'Text' }: { value: string; onChange: (v: string) => void; folder: string; label?: string }) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const { preview } = useStore()
  const [pick, setPick] = React.useState(false)
  const wrap = (before: string, after = before, ph = 'text') => {
    const t = ref.current!; const s = t.selectionStart, e = t.selectionEnd; const sel = value.slice(s, e) || ph
    const next = value.slice(0, s) + before + sel + after + value.slice(e); onChange(next)
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(s + before.length, s + before.length + sel.length) })
  }
  const line = (prefix: string) => {
    const t = ref.current!; const s = value.lastIndexOf('\n', t.selectionStart - 1) + 1
    onChange(value.slice(0, s) + prefix + value.slice(s)); requestAnimationFrame(() => { t.focus(); t.setSelectionRange(t.selectionStart + prefix.length, t.selectionStart + prefix.length) })
  }
  const insert = (text: string) => { const t = ref.current; const s = t ? t.selectionStart : value.length; onChange(value.slice(0, s) + text + value.slice(s)) }
  const tools: [React.ReactNode, string, () => void][] = [
    [<Heading2 />, 'Heading', () => line('## ')], [<Bold />, 'Bold', () => wrap('**')], [<Italic />, 'Italic', () => wrap('*')],
    [<Link2 />, 'Link', () => wrap('[', '](https://)', 'link text')], [<List />, 'Bullet list', () => line('- ')], [<ListOrdered />, 'Numbered list', () => line('1. ')],
    [<Quote />, 'Quote', () => line('> ')], [<Code />, 'Code', () => wrap('`')], [<ImagePlus />, 'Image', () => setPick(true)],
  ]
  return (
    <Tabs defaultValue="write">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <TabsList><TabsTrigger value="write">Write</TabsTrigger><TabsTrigger value="preview">Preview</TabsTrigger></TabsList>
      </div>
      <TabsContent value="write" className="grid gap-2">
        <div className="flex flex-wrap gap-0.5 rounded-md border p-1" role="toolbar" aria-label="Formatting">
          {tools.map(([icon, name, fn]) => (
            <Tooltip key={name}><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" className="size-8" onClick={fn} aria-label={name}>{icon}</Button></TooltipTrigger><TooltipContent>{name}</TooltipContent></Tooltip>
          ))}
        </div>
        <Textarea ref={ref} aria-label={label} value={value} onChange={e => onChange(e.target.value)} className="min-h-[360px] font-mono text-[13px] leading-relaxed" />
        <p className="text-muted-foreground text-xs">Markdown: ## heading, **bold**, *italic*, [link](https://…), - list, &gt; quote. Leave a blank line between paragraphs.</p>
      </TabsContent>
      <TabsContent value="preview">
        <div className="prose-cms min-h-[360px] rounded-md border p-5" dangerouslySetInnerHTML={{ __html: md(value, preview) || '<p class="text-muted-foreground">Nothing written yet.</p>' }} />
      </TabsContent>
      <MediaPicker open={pick} onOpenChange={setPick} folder={folder} title="Insert image" multiple={false} onPick={p => p[0] && insert(`\n![Describe the image](${p[0]})\n`)} />
    </Tabs>
  )
}
