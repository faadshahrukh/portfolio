import * as React from 'react'
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Plus, Star, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { TextField, TextList, ObjList, Section, move, Field } from '@/components/fields'
import { MediaPicker, Thumb, ImageSlot } from '@/components/media'
import { useStore } from '@/lib/store'
import { TAGS, type Project, type CaseStudy } from '@/lib/types'
import { slugify } from '@/lib/frontmatter'
import { cn } from '@/lib/utils'

const blank = (name: string, slug: string): Project => ({
  key: name, name, slug, n: 0, featured: false, tags: [], desc: '', meta: '', ext: '', cat: '', year: String(new Date().getFullYear()),
  ctx: '', scope: '', imgs: [], crop: null, role: '', result: '', caseStudy: { lead: '', overview: [''] },
  thumb: { src: '', alt: '', bg: '#cfcfcf', fill: false },
})

export function ProjectsEditor({ siteUrl }: { siteUrl: string }) {
  const { content, set } = useStore()
  const projects = content!.projects
  const [sel, setSel] = React.useState(0)
  const [confirm, setConfirm] = React.useState(false)
  const p = projects[sel]
  const update = (v: Partial<Project>) => set('projects', ps => ps.map((x, i) => i === sel ? { ...x, ...v } : x))
  const featured = projects.filter(x => x.featured).length

  const add = () => {
    let n = projects.length + 1, slug = `new-project-${n}`
    while (projects.some(x => x.slug === slug)) slug = `new-project-${++n}`
    set('projects', ps => [...ps, blank('New project', slug)]); setSel(projects.length)
  }
  const remove = () => { set('projects', ps => ps.filter((_, i) => i !== sel)); setSel(s => Math.max(0, s - 1)) }

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="grid content-start gap-3">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground text-sm">{projects.length} projects · order = strongest first</p>
          <Button size="sm" onClick={add}><Plus />Add</Button>
        </div>
        <ol className="grid max-h-[42vh] gap-1.5 overflow-y-auto pr-1 lg:max-h-none lg:overflow-visible lg:pr-0" aria-label="Projects">
          {projects.map((x, i) => (
            <li key={x.slug + i}>
              <div className={cn('flex items-center gap-2 rounded-lg border p-1.5 pr-1 transition-colors', i === sel ? 'border-primary bg-primary/5' : 'hover:bg-accent')}>
                <button type="button" onClick={() => setSel(i)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-md" aria-current={i === sel}>
                  <Thumb path={x.thumb?.src || x.imgs[0]} className="size-11 shrink-0" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 truncate text-sm font-medium">{x.featured && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}{x.name || 'Untitled'}</span>
                    <span className="text-muted-foreground block truncate text-xs">{String(i + 1).padStart(2, '0')} · {x.cat || 'No category'}</span>
                  </span>
                </button>
                <div className="flex flex-col">
                  <Button variant="ghost" size="icon" className="size-6" disabled={i === 0} onClick={() => { set('projects', ps => move(ps, i, -1)); if (sel === i) setSel(i - 1); else if (sel === i - 1) setSel(i) }} aria-label={`Move ${x.name} up`}><ArrowUp className="size-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="size-6" disabled={i === projects.length - 1} onClick={() => { set('projects', ps => move(ps, i, 1)); if (sel === i) setSel(i + 1); else if (sel === i + 1) setSel(i) }} aria-label={`Move ${x.name} down`}><ArrowDown className="size-3.5" /></Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-muted-foreground text-xs">Featured projects show on the home page and in the loader. {featured} featured{featured !== 3 ? ' (3 fits the layout best)' : ''}.</p>
      </aside>

      {p ? (
        <div className="grid min-w-0 content-start gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{p.name || 'Untitled'}</h2>
              <a className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs" href={`${siteUrl}work/${p.slug}/`} target="_blank" rel="noreferrer">/work/{p.slug}/ <ExternalLink className="size-3" /></a>
            </div>
            <Button variant="outline" size="sm" className="text-destructive" onClick={() => setConfirm(true)}><Trash2 />Delete project</Button>
          </div>

          <Tabs defaultValue="basics" key={sel}>
            <TabsList>
              <TabsTrigger value="basics">Basics</TabsTrigger>
              <TabsTrigger value="images">Images · {p.imgs.length}</TabsTrigger>
              <TabsTrigger value="case">Case study</TabsTrigger>
            </TabsList>
            <TabsContent value="basics" className="mt-3 grid gap-5"><Basics p={p} update={update} slugs={projects.filter((_, i) => i !== sel).map(x => x.slug)} /></TabsContent>
            <TabsContent value="images" className="mt-3 grid gap-5"><Images p={p} update={update} /></TabsContent>
            <TabsContent value="case" className="mt-3 grid gap-5"><Case p={p} update={update} /></TabsContent>
          </Tabs>

          <AlertDialog open={confirm} onOpenChange={setConfirm}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {p.name}?</AlertDialogTitle>
                <AlertDialogDescription>Its case-study page disappears from the site when you publish. Its images stay in the repository. Until you publish, “Discard changes” brings it back.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={remove}>Delete</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : <p className="text-muted-foreground">No projects yet. Add one to start.</p>}
    </div>
  )
}

function Basics({ p, update, slugs }: { p: Project; update: (v: Partial<Project>) => void; slugs: string[] }) {
  const clash = slugs.includes(p.slug)
  return (
    <>
      <Section title="Project">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Name" value={p.name} onChange={v => update({ name: v, key: p.key === p.name ? v : p.key })} />
          <Field label="Page address" hint={clash ? <span className="text-destructive">Another project already uses this address.</span> : 'Lowercase words and dashes. Changing it changes the case-study link.'}>
            {id => <div className="flex"><span className="bg-muted text-muted-foreground inline-flex items-center rounded-l-md border border-r-0 px-2.5 text-sm">/work/</span><Input id={id} className="rounded-l-none" value={p.slug} aria-invalid={clash} onChange={e => update({ slug: slugify(e.target.value) || e.target.value.toLowerCase() })} /></div>}
          </Field>
        </div>
        <TextField label="Short description" multiline rows={4} value={p.desc} onChange={v => update({ desc: v })} hint="Shown on the work grid, the featured rows and in link previews." />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="flex items-center gap-3"><Switch id="feat" checked={p.featured} onCheckedChange={v => update({ featured: v })} /><Label htmlFor="feat">Featured on the home page</Label></div>
          <fieldset className="flex flex-wrap items-center gap-4">
            <legend className="sr-only">Filters</legend>
            <span className="text-sm font-medium">Filters:</span>
            {TAGS.map(t => (
              <div key={t.id} className="flex items-center gap-2">
                <Checkbox id={`tag-${t.id}`} checked={p.tags.includes(t.id)} onCheckedChange={v => update({ tags: v ? [...p.tags, t.id] : p.tags.filter(x => x !== t.id) })} />
                <Label htmlFor={`tag-${t.id}`} className="font-normal">{t.label}</Label>
              </div>
            ))}
          </fieldset>
        </div>
      </Section>
      <Section title="Details" description="The facts under each project. Leave a field empty rather than guessing.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TextField label="Category" placeholder="Mobile app" value={p.cat} onChange={v => update({ cat: v })} />
          <TextField label="Year" placeholder="2025" value={p.year} onChange={v => update({ year: v })} />
          <TextField label="Context" placeholder="Client: SIMEC" value={p.ctx} onChange={v => update({ ctx: v })} />
          <TextField label="Scope" placeholder="Branding, UX/UI" value={p.scope} onChange={v => update({ scope: v })} className="sm:col-span-2 xl:col-span-1" />
          <TextField label="Tile label" placeholder="Branding, strategy, UX/UI" value={p.meta} onChange={v => update({ meta: v })} hint="Small caption under the tile on the work grid." />
          <TextField label="External link" placeholder="https://…" value={p.ext} onChange={v => update({ ext: v })} />
          <TextField label="Role" value={p.role} onChange={v => update({ role: v })} />
          <TextField label="Result" value={p.result} onChange={v => update({ result: v })} hint="Only with a real, sourced number." className="sm:col-span-2" />
        </div>
      </Section>
    </>
  )
}

function Images({ p, update }: { p: Project; update: (v: Partial<Project>) => void }) {
  const [open, setOpen] = React.useState(false)
  const t = p.thumb || { src: '', alt: '', bg: '#cfcfcf', fill: false }
  return (
    <>
      <Section title="Case-study images" description="The first image is the cover; the rest run down the page in pairs and singles. Click to enlarge on the site." actions={<Button size="sm" variant="outline" onClick={() => setOpen(true)}><ImagePlus />Add images</Button>}>
        {p.imgs.length ? (
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {p.imgs.map((src, i) => (
              <li key={src + i} className="group bg-card relative overflow-hidden rounded-lg border">
                <Thumb path={src} className="aspect-[4/3] w-full rounded-none" />
                <div className="flex items-center justify-between gap-1 p-1.5">
                  <Badge variant={i === 0 ? 'default' : 'secondary'}>{i === 0 ? 'Cover' : `Fig. ${String(i + 1).padStart(2, '0')}`}</Badge>
                  <div className="flex">
                    <Button variant="ghost" size="icon" className="size-7" disabled={i === 0} onClick={() => update({ imgs: move(p.imgs, i, -1) })} aria-label="Move earlier"><ArrowUp className="size-3.5 -rotate-90" /></Button>
                    <Button variant="ghost" size="icon" className="size-7" disabled={i === p.imgs.length - 1} onClick={() => update({ imgs: move(p.imgs, i, 1) })} aria-label="Move later"><ArrowDown className="size-3.5 -rotate-90" /></Button>
                    <Button variant="ghost" size="icon" className="hover:text-destructive size-7" onClick={() => update({ imgs: p.imgs.filter((_, j) => j !== i) })} aria-label="Remove image"><X className="size-3.5" /></Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="text-muted-foreground text-sm">No images yet.</p>}
      </Section>
      <Section title="Grid tile" description="How the project looks on the work grid and in the loader.">
        <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <ImageSlot label="Tile image" path={t.src} folder="img/p" prefix={p.slug} onChange={src => update({ thumb: { ...t, src } })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Image description (alt text)" value={t.alt} onChange={v => update({ thumb: { ...t, alt: v } })} hint="What the picture shows, for screen readers." className="sm:col-span-2" />
            <Field label="Background colour" hint="Fills around images that don’t cover the tile.">
              {id => <div className="flex gap-2"><input id={id} type="color" value={/^#[0-9a-f]{6}$/i.test(t.bg) ? t.bg : '#cfcfcf'} onChange={e => update({ thumb: { ...t, bg: e.target.value } })} className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1" /><Input value={t.bg} onChange={e => update({ thumb: { ...t, bg: e.target.value } })} className="font-mono" /></div>}
            </Field>
            <div className="flex items-center gap-3 self-center"><Switch id="fill" checked={t.fill} onCheckedChange={v => update({ thumb: { ...t, fill: v } })} /><Label htmlFor="fill">Image fills the whole tile</Label></div>
          </div>
        </div>
      </Section>
      <MediaPicker open={open} onOpenChange={setOpen} folder="img/p" prefix={p.slug} onPick={paths => update({ imgs: [...p.imgs, ...paths.filter(x => !p.imgs.includes(x))], thumb: t.src ? t : { ...t, src: paths[0] } })} />
    </>
  )
}

function Case({ p, update }: { p: Project; update: (v: Partial<Project>) => void }) {
  const c: CaseStudy = p.caseStudy || {}
  const up = (v: Partial<CaseStudy>) => update({ caseStudy: { ...c, ...v } })
  const item = [{ key: 't', label: 'Title' }, { key: 'd', label: 'Detail', multiline: true }] as const
  return (
    <>
      <Section title="Header" description="Empty fields are left off the page.">
        <TextField label="Lead" multiline value={c.lead} onChange={v => up({ lead: v })} hint="One or two sentences under the title. Falls back to the short description." />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Client" value={c.client} onChange={v => up({ client: v })} />
          <TextField label="Platform" value={c.platform} onChange={v => up({ platform: v })} />
          <TextField label="My role" value={c.role} onChange={v => up({ role: v })} />
        </div>
      </Section>
      <Section title="Story">
        <TextList label="Overview" addLabel="Add paragraph" items={c.overview} onChange={v => up({ overview: v })} />
        <ObjList label="The challenge" addLabel="Add challenge" items={c.challenge} onChange={v => up({ challenge: v })} cols={[...item]} blank={{ t: '', d: '' }} />
        <ObjList label="What I designed" addLabel="Add item" items={c.built} onChange={v => up({ built: v })} cols={[...item]} blank={{ t: '', d: '' }} />
        <TextList label="Approach" addLabel="Add point" items={c.approach} onChange={v => up({ approach: v })} hint="One point shows as a pull quote; several show as a numbered list." />
      </Section>
      <Section title="Outcome and links">
        <ObjList label="Outcome" addLabel="Add result" items={c.outcome} onChange={v => up({ outcome: v })} cols={[{ key: 'n', label: 'Figure', placeholder: '35%', width: 'sm:max-w-40' }, { key: 'l', label: 'What it measures', placeholder: 'More engagement after the redesign' }]} blank={{ n: '', l: '' }} hint="Only real, sourced results: say what changed, compared with what, and where the number comes from." />
        <TextList label="What I learned" addLabel="Add paragraph" items={c.learnings} onChange={v => up({ learnings: v })} />
        <ObjList label="Links" addLabel="Add link" items={c.links} onChange={v => up({ links: v })} cols={[{ key: 'l', label: 'Label', placeholder: 'Prototype video' }, { key: 'h', label: 'URL', placeholder: 'https://…' }]} blank={{ l: '', h: '' }} />
      </Section>
    </>
  )
}
