// GET /api/save → { save: { data, updatedAt } | null }
// PUT /api/save { data } → { ok: true }
import { getSave, putSave, readSession, json } from './_lib.js'

const MAX_BYTES = 20_000

export async function GET(request) {
  const user = readSession(request)
  if (!user) return json({ error: 'Not logged in' }, 401)
  try {
    return json({ save: await getSave(user.id) })
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error' }, 500)
  }
}

export async function PUT(request) {
  const user = readSession(request)
  if (!user) return json({ error: 'Not logged in' }, 401)
  const text = await request.text()
  if (text.length > MAX_BYTES) return json({ error: 'Save too large' }, 413)
  let data
  try { data = JSON.parse(text).data } catch { return json({ error: 'Bad request' }, 400) }
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.day !== 'number') {
    return json({ error: 'Bad save' }, 400)
  }
  try {
    await putSave(user.id, data)
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error' }, 500)
  }
}
