import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Chips, ObjList, Section, TextField, TextList } from '@/components/fields'
import { useStore } from '@/lib/store'
import type { Config } from '@/lib/types'

export function ProfileEditor() {
  const { content, set } = useStore()
  const c = content!.config
  const up = (v: Partial<Config>) => set('config', old => ({ ...old, ...v }))
  const r = c.resume
  const ur = (v: Partial<Config['resume']>) => up({ resume: { ...r, ...v } })
  return (
    <Tabs defaultValue="basics" className="gap-4">
      <TabsList className="w-full sm:w-fit">
        <TabsTrigger value="basics">About</TabsTrigger>
        <TabsTrigger value="resume">Resume</TabsTrigger>
        <TabsTrigger value="process">Process</TabsTrigger>
        <TabsTrigger value="ask">Ask Faad</TabsTrigger>
      </TabsList>

      <TabsContent value="basics" className="grid gap-5">
        <Section title="Contact and status">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Email" value={c.email} onChange={v => up({ email: v })} hint="Used on Contact, the footer and the /contact command." />
            <TextField label="Availability" value={c.status} onChange={v => up({ status: v })} placeholder="Open to senior product design roles" hint="Optional. Leave empty to hide it." />
          </div>
          <TextField label="whoami" value={c.whoami} onChange={v => up({ whoami: v })} hint="What the terminal prints for the whoami command." />
        </Section>
        <Section title="Numbers on the About page" description="Only facts you can back up.">
          <ObjList label="Stats" items={c.stats} onChange={v => up({ stats: v })} cols={[{ key: 'n', label: 'Figure', placeholder: '7+', width: 'sm:max-w-32' }, { key: 'l', label: 'Label', placeholder: 'Years designing digital products' }]} blank={{ n: '', l: '' }} addLabel="Add stat" />
        </Section>
        <Section title="Experience (About page)">
          <ObjList label="Roles" items={c.experience} onChange={v => up({ experience: v })} cols={[{ key: 'title', label: 'Title' }, { key: 'co', label: 'Company' }, { key: 'when', label: 'When', placeholder: 'Sep 2024 → Present' }, { key: 'tag', label: 'Tag', placeholder: 'Contract' }]} blank={{ title: '', co: '', when: '' }} addLabel="Add role" />
        </Section>
        <Section title="Education">
          <ObjList label="Education" items={c.education} onChange={v => up({ education: v })} cols={[{ key: 'what', label: 'Qualification' }, { key: 'where', label: 'Where' }, { key: 'when', label: 'When' }]} blank={{ what: '', where: '', when: '' }} addLabel="Add education" />
        </Section>
        <Section title="Skills and tools (About page)">
          <Chips label="Skills" items={c.skills} onChange={v => up({ skills: v })} />
          <Chips label="Tools" items={c.tools} onChange={v => up({ tools: v })} />
        </Section>
      </TabsContent>

      <TabsContent value="resume" className="grid gap-5">
        <Section title="Summary" description="The /resume page. The downloadable PDF is a separate file (assets/Faad_Shahrukh_Resume.pdf).">
          <TextField label="Tagline" value={r.tagline} onChange={v => ur({ tagline: v })} />
          <TextField label="Summary" multiline rows={5} value={r.summary} onChange={v => ur({ summary: v })} />
        </Section>
        <Section title="Work experience">
          <ObjList label="Roles" items={r.roles} onChange={v => ur({ roles: v })} cols={[{ key: 'title', label: 'Title' }, { key: 'co', label: 'Company' }, { key: 'when', label: 'When' }]} blank={{ title: '', co: '', when: '', points: [''] }} addLabel="Add role"
            render={(role, set) => <TextList label="Bullet points" addLabel="Add bullet" items={role.points} onChange={points => set({ ...role, points })} />} />
        </Section>
        <Section title="Core strengths">
          <ObjList label="Strengths" items={r.strengths} onChange={v => ur({ strengths: v })} cols={[{ key: 'k', label: 'Strength' }, { key: 'v', label: 'Description', multiline: true }]} blank={{ k: '', v: '' }} addLabel="Add strength" />
        </Section>
        <Section title="Key projects">
          <ObjList label="Projects" items={r.projects} onChange={v => ur({ projects: v })} cols={[{ key: 'name', label: 'Name' }, { key: 'd', label: 'Description', multiline: true }]} blank={{ name: '', d: '', links: [] }} addLabel="Add project"
            render={(pr, set) => <ObjList label="Links" items={pr.links} onChange={links => set({ ...pr, links })} cols={[{ key: 'l', label: 'Label', placeholder: 'Figma' }, { key: 'h', label: 'URL' }]} blank={{ l: '', h: '' }} addLabel="Add link" />} />
        </Section>
        <Section title="Skills, tools and more">
          <Chips label="Skills" items={r.skills} onChange={v => ur({ skills: v })} />
          <Chips label="Tools" items={r.tools} onChange={v => ur({ tools: v })} />
          <Chips label="Languages" items={r.languages} onChange={v => ur({ languages: v })} placeholder="English (fluent)" />
          <TextList label="Achievements" items={r.achievements} onChange={v => ur({ achievements: v })} addLabel="Add achievement" />
        </Section>
      </TabsContent>

      <TabsContent value="process" className="grid gap-5">
        <Section title="Design process" description="The six steps on the Process page, its player and the home page card. Keep it to Faad’s real steps.">
          <ObjList label="Steps" items={c.process} onChange={v => up({ process: v })} cols={[{ key: 't', label: 'Step', placeholder: 'Explore' }, { key: 'cmd', label: 'Terminal command', placeholder: 'explore --goals' }, { key: 'd', label: 'What happens', multiline: true }, { key: 'out', label: 'What you get (comma separated)', placeholder: 'Wireframes, Prototypes' }, { key: 'time', label: 'Typical time (optional)', placeholder: '1–2 weeks' }]} blank={{ t: '', d: '', cmd: '', out: '', time: '' }} addLabel="Add step" />
        </Section>
      </TabsContent>

      <TabsContent value="ask" className="grid gap-5">
        <Section title="What Ask Faad knows" description="Background the Ask Faad box answers from. Plain facts only; it shouldn’t claim anything that isn’t here.">
          <TextField label="Profile" multiline rows={16} value={c.profile} onChange={v => up({ profile: v })} />
        </Section>
        <Section title="Ready-made answers" description="Used when the live answer isn’t available, picked by what the question is about.">
          {([['process', 'Questions about process or approach'], ['trade', 'Questions about TradeMind'], ['work', 'Questions about work, hiring or IRINFOSYS'], ['def', 'Anything else']] as const).map(([k, l]) => (
            <TextField key={k} label={l} multiline rows={3} value={c.fallback?.[k]} onChange={v => up({ fallback: { ...c.fallback, [k]: v } })} />
          ))}
        </Section>
      </TabsContent>
    </Tabs>
  )
}
