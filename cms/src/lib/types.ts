export type Item = { t: string; d?: string }
export type Link = { l: string; h: string }
export type CaseStudy = {
  lead?: string; client?: string; platform?: string; role?: string
  overview?: string[]; challenge?: Item[]; built?: Item[]; approach?: string[]
  outcome?: { n: string; l: string }[]; learnings?: string[]; links?: Link[]
}
export type Project = {
  key: string; name: string; slug: string; n: number; featured: boolean; tags: string[]
  desc: string; meta: string; ext: string; cat: string; year: string; ctx: string; scope: string
  imgs: string[]; crop: { op: string; oz: number } | null; role: string; result: string
  caseStudy: CaseStudy | null
  thumb: { src: string; alt: string; bg: string; fill: boolean }
}
export type PlayItem = { k: 'img' | 'video' | 'vimeo' | 'play'; t: string; s: 's' | 'w' | 't' | 'b'; src?: string; id?: string; hash?: string; poster?: string; tag?: string; d?: string }
export type Config = {
  email: string; status: string; whoami: string; profile: string; fallback: Record<string, string>
  process: { t: string; d: string; cmd: string; out?: string; time?: string }[]
  experience: { when: string; co: string; title: string; tag?: string }[]
  stats: { n: string; l: string }[]
  skills: string[]; tools: string[]
  education: { when: string; where: string; what: string }[]
  resume: {
    tagline?: string; summary: string
    roles: { title: string; co: string; when: string; points: string[] }[]
    strengths?: { k: string; v: string }[]
    projects: { name: string; d: string; links?: Link[] }[]
    skills: string[]; tools: string[]; languages: string[]; achievements: string[]
  }
  [k: string]: unknown
}
export type Post = { slug: string; title: string; date: string; summary: string; draft: boolean; body: string; extra: Record<string, string> }
export type Now = { updated: string; body: string }
export const TAGS = [
  { id: 'mobile', label: 'Mobile apps' },
  { id: 'product', label: 'Product & SaaS' },
  { id: 'brand', label: 'Brand & web' },
] as const
