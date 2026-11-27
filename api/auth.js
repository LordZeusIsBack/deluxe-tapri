// GET  /api/auth                         → { user } (or { user: null })
// POST /api/auth { action: 'signup' | 'login', username, password }
// POST /api/auth { action: 'logout' }
import { findUser, createUser, hashPassword, checkPassword, sessionCookie, clearCookie, readSession, json } from './_lib.js'

const USERNAME_RE = /^[a-z0-9_]{3,20}$/

export async function GET(request) {
  return json({ user: readSession(request) })
}

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return json({ error: 'Bad request' }, 400) }
  const { action } = body || {}

  if (action === 'logout') return json({ ok: true }, 200, { 'set-cookie': clearCookie() })

  const username = String(body.username || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!USERNAME_RE.test(username)) return json({ error: 'Username: 3–20 letters, numbers or _' }, 400)
  if (password.length < 6 || password.length > 200) return json({ error: 'Password must be at least 6 characters' }, 400)

  try {
    if (action === 'signup') {
      const user = await createUser(username, hashPassword(password))
      if (!user) return json({ error: 'That username is taken' }, 409)
      return json({ user: { id: user.id, username: user.username } }, 200, { 'set-cookie': sessionCookie(user) })
    }
    if (action === 'login') {
      const user = await findUser(username)
      if (!user || !checkPassword(password, user.pass_hash)) return json({ error: 'Wrong username or password' }, 401)
      return json({ user: { id: user.id, username: user.username } }, 200, { 'set-cookie': sessionCookie(user) })
    }
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error, try again' }, 500)
  }
  return json({ error: 'Unknown action' }, 400)
}
