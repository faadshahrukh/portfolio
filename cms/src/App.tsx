import * as React from 'react'
import { BookOpen, Briefcase, StickyNote, CheckCircle2, CircleDashed, ExternalLink, FileClock, KeyRound, Loader2, LogOut, Moon, Rocket, Sparkles, Sun, Undo2, User, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Field } from '@/components/fields'
import { GitHubRepo, LocalRepo, textToB64, type Repo, type GitHubAuth } from '@/lib/repo'
import { fetchUsers, findUser, open as vaultOpen, seal, passwordProblem, USERS_PATH, type UsersFile } from '@/lib/vault'
import { StoreProvider, useStore } from '@/lib/store'
import { ProjectsEditor } from '@/editors/Projects'
import { PlaygroundEditor, NowEditor } from '@/editors/Content'
import { BlogEditor } from '@/editors/Blog'
import { ProfileEditor } from '@/editors/Profile'
import { NotesEditor } from '@/editors/Notes'
import { cn } from '@/lib/utils'

/* where the site lives: the CMS is served from <site>/admin/ */
const SITE = new URL('..', location.href.split(/[?#]/)[0]).href
const DEFAULTS = (() => {
  const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : 'faadshahrukh'
  const repo = location.hostname.endsWith('.github.io') ? (location.pathname.split('/').filter(Boolean)[0] || 'portfolio') : 'portfolio'
  return { owner, repo, branch: 'main', site: location.hostname.endsWith('.github.io') ? SITE : `https://${owner}.github.io/${repo}/` }
})()
const KEY = 'cms.github'
const loadAuth = (): GitHubAuth | null => { try { return JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || 'null') } catch { return null } }

export default function App() {
  const local = new URLSearchParams(location.search).has('local') && import.meta.env.DEV
  const [auth, setAuth] = React.useState<GitHubAuth | null>(loadAuth)
  const repo = React.useMemo<Repo | null>(() => local ? new LocalRepo() : auth ? new GitHubRepo(auth) : null, [auth, local])
  const signOut = () => { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY) } catch { /* storage off */ } setAuth(null) }
  return (
    <TooltipProvider>
      {repo ? <StoreProvider repo={repo}><Shell onSignOut={local ? undefined : signOut} site={local ? DEFAULTS.site : auth!.site} /></StoreProvider> : <SignIn onDone={setAuth} />}
      <Toaster position="bottom-right" richColors closeButton />
    </TooltipProvider>
  )
}

/* ---------- sign in: username + password (the GitHub token is stored encrypted, see lib/vault) ---------- */
function SignIn({ onDone }: { onDone: (a: GitHubAuth) => void }) {
  const [users, setUsers] = React.useState<UsersFile | null>(null)
  const [mode, setMode] = React.useState<'login' | 'setup'>('login')
  React.useEffect(() => { fetchUsers().then(u => { setUsers(u); if (!u.users.length) setMode('setup') }) }, [])
  const keep = (a: GitHubAuth, remember: boolean) => { try { (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(a)) } catch { /* private mode */ } onDone(a) }
  return (
    <main className="bg-muted/40 grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="bg-primary text-primary-foreground mb-2 grid size-10 place-items-center rounded-lg font-mono text-sm">&gt;_</div>
          <CardTitle className="text-xl">{mode === 'login' ? 'Sign in' : users?.users.length ? 'Add or change a user' : 'Set up sign-in'}</CardTitle>
          <CardDescription>{mode === 'login' ? 'Portfolio CMS · faadshahrukh.github.io' : 'Connect the CMS to GitHub once, then sign in with a username and password.'}</CardDescription>
        </CardHeader>
        {!users ? <CardContent><p className="text-muted-foreground flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" />Loading…</p></CardContent>
          : mode === 'login' ? <Login users={users} onDone={keep} onSetup={() => setMode('setup')} />
          : <Setup users={users} onDone={keep} onBack={users.users.length ? () => setMode('login') : undefined} />}
      </Card>
    </main>
  )
}

function Login({ users, onDone, onSetup }: { users: UsersFile; onDone: (a: GitHubAuth, remember: boolean) => void; onSetup: () => void }) {
  const [username, setUsername] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [remember, setRemember] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const u = findUser(users, username)
      let auth: GitHubAuth
      try { if (!u) throw 0; auth = await vaultOpen(u, password) } catch { throw new Error('Username or password is incorrect.') }
      try { await new GitHubRepo(auth).verify() } catch (e) { throw new Error(`Signed in, but GitHub refused the saved access: ${(e as Error).message} Use “Add or change a user” with a new token.`) }
      onDone({ ...auth, site: DEFAULTS.site }, remember)
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  return (
    <form onSubmit={submit}>
      <CardContent className="grid gap-4">
        <Field label="Username">{id => <Input id={id} autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={e => setUsername(e.target.value)} required autoFocus />}</Field>
        <Field label="Password">{id => <Input id={id} type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />}</Field>
        <div className="flex items-center gap-2"><Checkbox id="rem" checked={remember} onCheckedChange={v => setRemember(!!v)} /><Label htmlFor="rem" className="font-normal">Keep me signed in on this device</Label></div>
        {err && <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">{err}</p>}
      </CardContent>
      <CardFooter className="mt-6 flex-col gap-3">
        <Button className="w-full" disabled={busy || !username || !password}>{busy ? <Loader2 className="animate-spin" /> : <KeyRound />}{busy ? 'Signing in…' : 'Sign in'}</Button>
        <Button type="button" variant="link" size="sm" className="text-muted-foreground" onClick={onSetup}>Add or change a user</Button>
      </CardFooter>
    </form>
  )
}

function Setup({ users, onDone, onBack }: { users: UsersFile; onDone: (a: GitHubAuth, remember: boolean) => void; onBack?: () => void }) {
  const [token, setToken] = React.useState('')
  const [repo, setRepo] = React.useState(`${DEFAULTS.owner}/${DEFAULTS.repo}`)
  const [username, setUsername] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  const problem = password ? passwordProblem(password, username) : ''
  const mismatch = confirm && confirm !== password ? 'The passwords don’t match.' : ''
  const exists = !!findUser(users, username)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (problem || mismatch || !/^[a-z0-9._-]{3,32}$/i.test(username.trim())) return
    setBusy(true)
    try {
      const [owner, name] = repo.trim().split('/')
      const auth: GitHubAuth = { token: token.trim(), owner, repo: name, branch: 'main', site: DEFAULTS.site }
      const gh = new GitHubRepo(auth)
      await gh.verify()
      // merge with the list on GitHub (not the possibly older copy the site is serving)
      const cur = await gh.read(USERS_PATH)
      const file: UsersFile = cur ? JSON.parse(cur.text) : { version: 1, users: [] }
      const entry = await seal(username, password, auth)
      file.users = [...file.users.filter(u => u.username !== entry.username), entry].sort((a, b) => a.username.localeCompare(b.username))
      await gh.commit([{ path: USERS_PATH, base64: textToB64(JSON.stringify(file, null, 1) + '\n') }], `CMS: ${exists ? 'change password for' : 'add user'} ${entry.username}`)
      toast.success(`Saved. You’re signed in now; “${entry.username}” works on other devices in about a minute.`)
      onDone(auth, true)
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const newToken = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Portfolio CMS')}&description=${encodeURIComponent('Edit the portfolio site')}&target_name=${encodeURIComponent(DEFAULTS.owner)}&contents=write&actions=read&expires_in=366`
  return (
    <form onSubmit={submit}>
      <CardContent className="grid gap-4">
        <div className="bg-muted/60 rounded-md p-3 text-xs leading-relaxed">
          <b>1.</b> Make a <a className="text-primary underline underline-offset-2" href={newToken} target="_blank" rel="noreferrer">GitHub token</a> for only the <b>{DEFAULTS.repo}</b> repository, with <b>Contents: Read and write</b> and <b>Actions: Read</b>.<br />
          <b>2.</b> Paste it here and choose a username and password. The token is saved encrypted with the password; the password isn’t saved anywhere.
        </div>
        <Field label="GitHub token">{id => <Input id={id} type="password" autoComplete="off" spellCheck={false} placeholder="github_pat_…" value={token} onChange={e => setToken(e.target.value)} required />}</Field>
        <Field label="Repository">{id => <Input id={id} value={repo} onChange={e => setRepo(e.target.value)} pattern="[\w.-]+/[\w.-]+" required />}</Field>
        <Field label="Username" hint={exists ? 'This user exists: saving changes their password.' : '3–32 letters, numbers, dots or dashes.'}>
          {id => <Input id={id} autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={e => setUsername(e.target.value)} pattern="[A-Za-z0-9._-]{3,32}" required />}
        </Field>
        <Field label="Password" hint={problem ? <span className="text-destructive">{problem}</span> : 'At least 12 characters. Anyone can try passwords against the published file, so make it a strong one.'}>
          {id => <Input id={id} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} aria-invalid={!!problem} required />}
        </Field>
        <Field label="Confirm password" hint={mismatch ? <span className="text-destructive">{mismatch}</span> : undefined}>
          {id => <Input id={id} type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} aria-invalid={!!mismatch} required />}
        </Field>
        {err && <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">{err}</p>}
      </CardContent>
      <CardFooter className="mt-6 flex-col gap-3">
        <Button className="w-full" disabled={busy || !token || !username || !password || !!problem || !confirm || !!mismatch}>{busy ? <Loader2 className="animate-spin" /> : <KeyRound />}{busy ? 'Saving…' : exists ? 'Change password and sign in' : 'Save and sign in'}</Button>
        {onBack && <Button type="button" variant="link" size="sm" className="text-muted-foreground" onClick={onBack}>Back to sign in</Button>}
      </CardFooter>
    </form>
  )
}

/* ---------- app shell ---------- */
const NAV = [
  { id: 'projects', label: 'Projects', icon: Briefcase },
  { id: 'playground', label: 'Lab', icon: Sparkles },
  { id: 'notes', label: 'Notes wall', icon: StickyNote },
  { id: 'blog', label: 'Blog', icon: BookOpen },
  { id: 'now', label: 'Now', icon: FileClock },
  { id: 'profile', label: 'Profile & resume', icon: User },
] as const
type View = typeof NAV[number]['id']

function Shell({ onSignOut, site }: { onSignOut?: () => void; site: string }) {
  const { repo, content, loading, error, changes, reload, discard, deploy } = useStore()
  const [view, setView] = React.useState<View>(() => (NAV.find(n => n.id === location.hash.slice(1))?.id) || 'projects')
  const [pub, setPub] = React.useState(false)
  const [undo, setUndo] = React.useState(false)
  const [dark, setDark] = React.useState(document.documentElement.classList.contains('dark'))
  React.useEffect(() => { history.replaceState(null, '', '#' + view) }, [view])
  const toggleTheme = () => { const d = !dark; setDark(d); document.documentElement.classList.toggle('dark', d); try { localStorage.setItem('cms.theme', d ? 'dark' : 'light') } catch { /* ignore */ } }

  if (loading && !content) return <div className="text-muted-foreground grid min-h-dvh place-items-center"><span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />Loading the site’s content…</span></div>
  if (error) return (
    <div className="grid min-h-dvh place-items-center p-4">
      <Card className="max-w-md"><CardHeader><CardTitle>Couldn’t load the content</CardTitle><CardDescription>{error}</CardDescription></CardHeader>
        <CardFooter className="gap-2"><Button onClick={reload}>Try again</Button>{onSignOut && <Button variant="outline" onClick={onSignOut}>Sign out</Button>}</CardFooter></Card>
    </div>
  )
  const label = NAV.find(n => n.id === view)!.label
  return (
    <div className="grid min-h-dvh lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="bg-sidebar sticky top-0 z-20 flex gap-1 overflow-x-auto border-b px-3 py-2 lg:h-dvh lg:flex-col lg:border-r lg:border-b-0 lg:px-3 lg:py-4">
        <div className="mb-4 hidden items-center gap-2.5 px-2 lg:flex">
          <div className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-md font-mono text-xs">&gt;_</div>
          <div className="min-w-0"><p className="text-sm font-semibold">Portfolio CMS</p><p className="text-muted-foreground truncate text-xs">{repo.label}</p></div>
        </div>
        <nav className="flex gap-1 lg:flex-col" aria-label="Sections">
          {NAV.map(n => (
            <button key={n.id} type="button" onClick={() => setView(n.id)} aria-current={view === n.id ? 'page' : undefined}
              className={cn('flex h-9 shrink-0 items-center gap-2.5 rounded-md px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', view === n.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
              <n.icon className="size-4" />{n.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden gap-1 lg:grid">
          <Button variant="ghost" className="justify-start" asChild><a href={site} target="_blank" rel="noreferrer"><ExternalLink />View site</a></Button>
          <Button variant="ghost" className="justify-start" onClick={toggleTheme}>{dark ? <Sun /> : <Moon />}{dark ? 'Light mode' : 'Dark mode'}</Button>
          {onSignOut && <Button variant="ghost" className="justify-start" onClick={onSignOut}><LogOut />Sign out</Button>}
        </div>
      </aside>

      <div className="min-w-0">
        <header className="bg-background/90 sticky top-[53px] z-10 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur sm:px-6 lg:top-0">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="text-lg font-semibold">{label}</h1>
            <DeployBadge />
          </div>
          <div className="flex items-center gap-2">
            {changes.length > 0 && <Button variant="ghost" size="sm" onClick={() => setUndo(true)}><Undo2 />Discard</Button>}
            <Button size="sm" onClick={() => setPub(true)} disabled={!changes.length}>
              <Rocket />Publish{changes.length ? <Badge variant="secondary" className="ml-0.5 h-5 min-w-5 rounded-full px-1.5">{changes.length}</Badge> : null}
            </Button>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={toggleTheme} aria-label="Toggle dark mode">{dark ? <Sun /> : <Moon />}</Button>
            <Button variant="ghost" size="icon" className="lg:hidden" asChild><a href={site} target="_blank" rel="noreferrer" aria-label="View site"><ExternalLink /></a></Button>
            {onSignOut && <Button variant="ghost" size="icon" className="lg:hidden" onClick={onSignOut} aria-label="Sign out"><LogOut /></Button>}
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          {view === 'projects' && <ProjectsEditor siteUrl={site} />}
          {view === 'playground' && <PlaygroundEditor />}
          {view === 'notes' && <NotesEditor />}
          {view === 'blog' && <BlogEditor siteUrl={site} />}
          {view === 'now' && <NowEditor />}
          {view === 'profile' && <ProfileEditor />}
          {deploy?.status === 'completed' && deploy.conclusion === 'success' && <p className="sr-only" role="status">Site updated</p>}
        </main>
      </div>

      <PublishDialog open={pub} onOpenChange={setPub} site={site} />
      <AlertDialog open={undo} onOpenChange={setUndo}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Discard {changes.length} unpublished change{changes.length === 1 ? '' : 's'}?</AlertDialogTitle><AlertDialogDescription>Everything goes back to what’s on the live site. Images you added but didn’t publish are dropped.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Keep editing</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => { discard(); toast('Changes discarded') }}>Discard</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function DeployBadge() {
  const { deploy, repo } = useStore()
  if (repo.kind === 'local') return <Badge variant="outline">Local files</Badge>
  if (!deploy) return null
  if (deploy.status === 'completed') return deploy.conclusion === 'success'
    ? <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"><CheckCircle2 />Live</Badge>
    : <Badge variant="outline" className="border-destructive/40 text-destructive gap-1" asChild><a href={deploy.url} target="_blank" rel="noreferrer"><XCircle />Deploy failed</a></Badge>
  return <Badge variant="outline" className="gap-1"><CircleDashed className="animate-spin" />{deploy.status === 'in_progress' ? 'Deploying…' : 'Queued…'}</Badge>
}

const NAMES: Record<string, string> = { '_src/projects.json': 'Projects', '_src/playground.json': 'Lab', '_src/config.json': 'Profile & resume', '_src/now.md': 'Now page' }
const nice = (p: string) => NAMES[p] || (p.startsWith('_src/posts/') ? `Post: ${p.slice(11, -3)}` : p.startsWith('img/') ? `Image: ${p.slice(4)}` : p)

function PublishDialog({ open, onOpenChange, site }: { open: boolean; onOpenChange: (o: boolean) => void; site: string }) {
  const { changes, publish, repo } = useStore()
  const auto = React.useMemo(() => {
    const parts = [...new Set(changes.map(c => nice(c.path).split(':')[0]))]
    return `Update ${parts.join(', ').toLowerCase()} from the CMS`
  }, [changes])
  const [msg, setMsg] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  React.useEffect(() => { if (open) { setMsg(''); setErr('') } }, [open])
  const go = async () => {
    setBusy(true); setErr('')
    try {
      await publish(msg.trim() || auto)
      onOpenChange(false)
      toast.success(repo.kind === 'github' ? 'Published. The site updates in about a minute.' : 'Saved to your local files. Run npm run build to see it.', repo.kind === 'github' ? { action: { label: 'View site', onClick: () => window.open(site, '_blank') } } : undefined)
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Publish {changes.length} change{changes.length === 1 ? '' : 's'}</DialogTitle>
          <DialogDescription>{repo.kind === 'github' ? 'Saved to GitHub as one commit; the live site rebuilds in about a minute.' : 'Written to the files in your working copy.'}</DialogDescription>
        </DialogHeader>
        <ul className="grid max-h-56 gap-1 overflow-y-auto rounded-md border p-2 text-sm">
          {changes.map(c => (
            <li key={c.path} className="flex items-center justify-between gap-3 px-1 py-0.5">
              <span className="truncate">{nice(c.path)}</span>
              <Badge variant={c.kind === 'deleted' ? 'destructive' : c.kind === 'added' ? 'default' : 'secondary'}>{c.kind}</Badge>
            </li>
          ))}
        </ul>
        <Field label="Note (optional)" hint="Shown in the GitHub history.">{id => <Textarea id={id} rows={2} placeholder={auto} value={msg} onChange={e => setMsg(e.target.value)} />}</Field>
        {err && <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">{err}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={go} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Rocket />}Publish</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
