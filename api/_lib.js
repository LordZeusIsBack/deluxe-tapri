// Shared helpers for the /api functions: database, password hashing, sessions.
// Files starting with "_" are not exposed as routes by Vercel.
import { neon } from '@neondatabase/serverless'
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto'

const COOKIE = 'tapri_session'
const SESSION_DAYS = 60

// ---------- database ----------
// Uses Neon Postgres (Vercel Marketplace → Storage → Neon), which injects DATABASE_URL.
// Without DATABASE_URL (local dev) an in-memory store is used so the UI still works.
let ready = null
function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!url) return null
  const sql = neon(url)
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS tapri_users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        pass_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
      await sql`CREATE TABLE IF NOT EXISTS tapri_saves (
        user_id INTEGER PRIMARY KEY REFERENCES tapri_users(id) ON DELETE CASCADE,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
    })().catch((e) => { ready = null; throw e })
  }
  return { sql, ready }
}

const mem = globalThis.__tapriMem || (globalThis.__tapriMem = { users: [], saves: new Map() })
if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL && process.env.VERCEL) {
  console.error('DATABASE_URL is not set — connect a Neon database to this Vercel project.')
}

export async function findUser(username) {
  const d = db()
  if (!d) return mem.users.find((u) => u.username === username) || null
  await d.ready
  const rows = await d.sql`SELECT id, username, pass_hash FROM tapri_users WHERE username = ${username}`
  return rows[0] || null
}

export async function createUser(username, passHash) {
  const d = db()
  if (!d) {
    if (mem.users.some((u) => u.username === username)) return null
    const u = { id: mem.users.length + 1, username, pass_hash: passHash }
    mem.users.push(u)
    return u
  }
  await d.ready
  const rows = await d.sql`INSERT INTO tapri_users (username, pass_hash) VALUES (${username}, ${passHash})
    ON CONFLICT (username) DO NOTHING RETURNING id, username`
  return rows[0] || null
}

export async function getSave(userId) {
  const d = db()
  if (!d) return mem.saves.get(userId) || null
  await d.ready
  const rows = await d.sql`SELECT data, updated_at FROM tapri_saves WHERE user_id = ${userId}`
  return rows[0] ? { data: rows[0].data, updatedAt: rows[0].updated_at } : null
}

export async function putSave(userId, data) {
  const d = db()
  if (!d) { mem.saves.set(userId, { data, updatedAt: new Date().toISOString() }); return }
  await d.ready
  await d.sql`INSERT INTO tapri_saves (user_id, data, updated_at) VALUES (${userId}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`
}

// ---------- passwords ----------
export function hashPassword(pw) {
  const salt = randomBytes(16)
  const hash = scryptSync(pw, salt, 64)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function checkPassword(pw, stored) {
  const [, saltB64, hashB64] = String(stored).split('$')
  if (!saltB64 || !hashB64) return false
  const expected = Buffer.from(hashB64, 'base64')
  const got = scryptSync(pw, Buffer.from(saltB64, 'base64'), expected.length)
  return timingSafeEqual(got, expected)
}

// ---------- sessions (signed cookie) ----------
function secret() {
  const s = process.env.AUTH_SECRET
  if (s) return s
  if (process.env.VERCEL_ENV === 'production') throw new Error('AUTH_SECRET is not set')
  return 'dev-only-secret'
}
const sign = (payload) => createHmac('sha256', secret()).update(payload).digest('base64url')

export function sessionCookie(user) {
  const exp = Date.now() + SESSION_DAYS * 864e5
  const payload = Buffer.from(JSON.stringify({ id: user.id, u: user.username, exp })).toString('base64url')
  const token = `${payload}.${sign(payload)}`
  const secure = process.env.VERCEL ? '; Secure' : ''
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`
}

export function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}

export function readSession(request) {
  const cookie = request.headers.get('cookie') || ''
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))
  if (!m) return null
  const [payload, sig] = m[1].split('.')
  if (!payload || !sig) return null
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(payload))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const s = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (!s.exp || s.exp < Date.now()) return null
    return { id: s.id, username: s.u }
  } catch { return null }
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  })
}
