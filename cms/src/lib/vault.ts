/* Username + password sign-in for a site with no server.
   The GitHub token is encrypted in the browser with a key derived from the password
   (PBKDF2-SHA256, 600,000 rounds → AES-256-GCM) and only the encrypted copy is published,
   in cms/public/users.json (served at /admin/users.json). The password is never stored or sent anywhere. */
import type { GitHubAuth } from './repo'
import { bytesToB64 } from './repo'

export const USERS_PATH = 'cms/public/users.json'
export type UserEntry = { username: string; salt: string; iv: string; data: string; iter: number; created: string }
export type UsersFile = { version: 1; users: UserEntry[] }

const ITER = 600_000
const fromB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const norm = (u: string) => u.trim().toLowerCase()

async function key(password: string, salt: Uint8Array<ArrayBuffer>, iter: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function seal(username: string, password: string, auth: GitHubAuth): Promise<UserEntry> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  const k = await key(password, salt, ITER)
  // the username is bound into the encryption, so an entry can't be copied to another name
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(norm(username)) }, k, new TextEncoder().encode(JSON.stringify(auth)))
  return { username: norm(username), salt: bytesToB64(salt), iv: bytesToB64(iv), data: bytesToB64(new Uint8Array(ct)), iter: ITER, created: new Date().toISOString().slice(0, 10) }
}

export async function open(entry: UserEntry, password: string): Promise<GitHubAuth> {
  const k = await key(password, fromB64(entry.salt), entry.iter)
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(entry.iv), additionalData: new TextEncoder().encode(entry.username) }, k, fromB64(entry.data))
  return JSON.parse(new TextDecoder().decode(pt))
}

/* the published list of users (encrypted entries only) */
export async function fetchUsers(): Promise<UsersFile> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}users.json`, { cache: 'no-store' })
    if (r.ok) { const j = await r.json(); if (Array.isArray(j.users)) return j }
  } catch { /* no users yet */ }
  return { version: 1, users: [] }
}

export const findUser = (f: UsersFile, username: string) => f.users.find(u => u.username === norm(username))
export const normUser = norm

/* a password worth encrypting a token with: 12+ characters, not just one kind of character */
export function passwordProblem(pw: string, username: string) {
  if (pw.length < 12) return 'Use at least 12 characters.'
  if (pw.toLowerCase().includes(norm(username)) && norm(username)) return 'Don’t include the username in the password.'
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(pw)).length
  if (kinds < 2 && pw.length < 20) return 'Mix letters with numbers or symbols, or use a longer passphrase.'
  return ''
}
