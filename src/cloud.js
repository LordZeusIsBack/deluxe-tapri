// Client for the /api functions: account + cloud save.
async function call(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    ...opts,
  })
  let body = null
  try { body = await res.json() } catch { /* empty */ }
  if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`)
  return body
}

export const cloud = {
  me: () => call('/api/auth').then((r) => r.user).catch(() => null),
  login: (username, password) => call('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login', username, password }) }).then((r) => r.user),
  signup: (username, password) => call('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'signup', username, password }) }).then((r) => r.user),
  logout: () => call('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }),
  load: () => call('/api/save').then((r) => r.save),
  save: (data) => call('/api/save', { method: 'PUT', body: JSON.stringify({ data }), keepalive: true }),
}
