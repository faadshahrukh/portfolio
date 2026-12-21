import * as React from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

let uid = 0
export function Field({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: (id: string) => React.ReactNode; className?: string }) {
  const id = React.useMemo(() => `f${++uid}`, [])
  return (
    <div className={cn('grid gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
      {hint && <p className="text-muted-foreground text-xs leading-relaxed">{hint}</p>}
    </div>
  )
}

export function TextField({ label, value, onChange, hint, multiline, placeholder, className, rows }: { label: string; value: string | undefined; onChange: (v: string) => void; hint?: React.ReactNode; multiline?: boolean; placeholder?: string; className?: string; rows?: number }) {
  return (
    <Field label={label} hint={hint} className={className}>
      {id => multiline
        ? <Textarea id={id} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} rows={rows ?? 3} />
        : <Input id={id} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </Field>
  )
}

export const move = <T,>(arr: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a }

function RowTools({ i, n, onMove, onRemove, label }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void; label: string }) {
  return (
    <div className="flex shrink-0 items-start gap-0.5">
      <Button type="button" variant="ghost" size="icon" className="size-8" disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}><ArrowUp /></Button>
      <Button type="button" variant="ghost" size="icon" className="size-8" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}><ArrowDown /></Button>
      <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive size-8" onClick={onRemove} aria-label={`Remove ${label}`}><Trash2 /></Button>
    </div>
  )
}

/* a list of strings: paragraphs, bullet points, lines */
export function TextList({ label, items, onChange, hint, multiline = true, addLabel = 'Add', placeholder }: { label: string; items: string[] | undefined; onChange: (v: string[]) => void; hint?: React.ReactNode; multiline?: boolean; addLabel?: string; placeholder?: string }) {
  const list = items ?? []
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between"><Label>{label}</Label><span className="text-muted-foreground text-xs">{list.length}</span></div>
      {hint && <p className="text-muted-foreground -mt-1 text-xs">{hint}</p>}
      {list.map((v, i) => (
        <div key={i} className="flex gap-2">
          {multiline
            ? <Textarea aria-label={`${label} ${i + 1}`} value={v} placeholder={placeholder} rows={2} onChange={e => onChange(list.map((x, j) => j === i ? e.target.value : x))} />
            : <Input aria-label={`${label} ${i + 1}`} value={v} placeholder={placeholder} onChange={e => onChange(list.map((x, j) => j === i ? e.target.value : x))} />}
          <RowTools i={i} n={list.length} label={`${label} ${i + 1}`} onMove={d => onChange(move(list, i, d))} onRemove={() => onChange(list.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...list, ''])}><Plus />{addLabel}</Button>
    </div>
  )
}

/* a list of small records, e.g. {t, d} items, roles, links */
export type Col<T> = { key: keyof T & string; label: string; multiline?: boolean; placeholder?: string; width?: string }
export function ObjList<T extends Record<string, unknown>>({ label, items, onChange, cols, blank, hint, addLabel = 'Add', render }: { label: string; items: T[] | undefined; onChange: (v: T[]) => void; cols: Col<T>[]; blank: T; hint?: React.ReactNode; addLabel?: string; render?: (item: T, set: (v: T) => void) => React.ReactNode }) {
  const list = items ?? []
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between"><Label>{label}</Label><span className="text-muted-foreground text-xs">{list.length}</span></div>
      {hint && <p className="text-muted-foreground -mt-2 text-xs">{hint}</p>}
      {list.map((item, i) => {
        const set = (v: T) => onChange(list.map((x, j) => j === i ? v : x))
        return (
          <div key={i} className="bg-muted/30 flex gap-2 rounded-lg border p-3">
            <div className={cn('grid min-w-0 flex-1 gap-3', cols.filter(c => !c.multiline).length > 1 && 'sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]')}>
              {cols.map(c => (
                <TextField key={c.key} label={c.label} value={item[c.key] as string} multiline={c.multiline} placeholder={c.placeholder} className={c.multiline ? 'sm:col-span-full' : c.width} onChange={v => set({ ...item, [c.key]: v })} />
              ))}
              {render && <div className="sm:col-span-full">{render(item, set)}</div>}
            </div>
            <RowTools i={i} n={list.length} label={`${label} ${i + 1}`} onMove={d => onChange(move(list, i, d))} onRemove={() => onChange(list.filter((_, j) => j !== i))} />
          </div>
        )
      })}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...list, { ...blank }])}><Plus />{addLabel}</Button>
    </div>
  )
}

/* short labels as chips: skills, tools, languages */
export function Chips({ label, items, onChange, hint, placeholder = 'Type and press Enter' }: { label: string; items: string[] | undefined; onChange: (v: string[]) => void; hint?: React.ReactNode; placeholder?: string }) {
  const [draft, setDraft] = React.useState('')
  const list = items ?? []
  const add = () => { const v = draft.trim(); if (v && !list.includes(v)) onChange([...list, v]); setDraft('') }
  return (
    <Field label={label} hint={hint}>
      {id => (
        <div className="grid gap-2">
          {list.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {list.map((v, i) => (
                <Badge key={v + i} variant="secondary" className="gap-1 py-1 pr-1 pl-2.5 text-sm font-normal">
                  {v}
                  <button type="button" className="hover:bg-background/60 rounded p-0.5" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label={`Remove ${v}`}><X className="size-3.5" /></button>
                </Badge>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input id={id} value={draft} placeholder={placeholder} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
            <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>Add</Button>
          </div>
        </div>
      )}
    </Field>
  )
}

export function Section({ title, description, children, actions }: { title: string; description?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-xl border p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1"><h3 className="font-semibold">{title}</h3>{description && <p className="text-muted-foreground text-sm">{description}</p>}</div>
        {actions}
      </div>
      {children}
    </section>
  )
}
