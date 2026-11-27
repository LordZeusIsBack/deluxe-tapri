import { useState } from 'react'
import { useGame } from '../store'
import { unlockAudio, sfx } from '../audio'
import { music } from '../music'

export function TitleScreen() {
  const newGame = useGame((s) => s.newGame)
  const cont = useGame((s) => s.continueGame)
  const hasSave = useGame((s) => s.hasSave)
  const start = (fn) => { unlockAudio(); sfx.bell(); fn(); music.start() }
  return (
    <div className="overlay title-screen">
      <div className="title-card">
        <div className="title-kicker">Ek kadak tapri simulator</div>
        <h1>DELUXE <span>SHOP</span></h1>
        <div className="title-sub">पान • चाय • सिगरेट • कोल्ड ड्रिंक</div>
        <ul className="howto">
          <li><b>☕ Brew chai</b> on the stove, keep cups ready.</li>
          <li><b>🍽️ Pick items</b> into your tray (keys 1–7 or click the counter).</li>
          <li><b>🙋 Serve</b> fast — late customers get annoyed, then angry, then <b>make a scene</b>: they bang the counter, smash your stock and make the whole line angry.</li>
          <li><b>🙏 Sorry</b> buys you time with an angry customer (but no tip). After 7 PM everyone is tired and grumpier.</li>
          <li><b>🚚 Mandi</b>: buy stock from dealers. Watch the daily rates!</li>
          <li><b>🛠️ Upgrade</b> your tapri. Rent goes up every day — don’t go broke.</li>
        </ul>
        <div className="title-actions">
          <button className="big-btn" onClick={() => start(newGame)}>🔑 Shutter Uthao! (New Game)</button>
          {hasSave && <button className="big-btn ghost" onClick={() => start(cont)}>▶ Continue</button>}
        </div>
        <AccountBox />
      </div>
    </div>
  )
}

function AccountBox() {
  const user = useGame((s) => s.user)
  const authChecked = useGame((s) => s.authChecked)
  const login = useGame((s) => s.login)
  const logout = useGame((s) => s.logout)
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!authChecked) return <div className="account-box muted">☁️ Checking account…</div>

  if (user) {
    return (
      <div className="account-box">
        ☁️ Logged in as <b>{user.username}</b> — progress saves to your account.
        <button className="link-btn" onClick={logout}>Log out</button>
      </div>
    )
  }

  if (!open) {
    return (
      <div className="account-box">
        Playing as guest (saved on this device only).
        <button className="link-btn" onClick={() => setOpen(true)}>Log in / Sign up to save online</button>
      </div>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(mode, username, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <div className="account-tabs">
        <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Log in</button>
        <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign up</button>
      </div>
      <input placeholder="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
      <input placeholder="Password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
      {error && <div className="account-error">{error}</div>}
      <div className="account-actions">
        <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
        <button className="big-btn small" disabled={busy}>{busy ? '…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
      </div>
    </form>
  )
}

export function DayEndScreen() {
  const s = useGame((st) => st.stats)
  const day = useGame((st) => st.day)
  const money = useGame((st) => st.money)
  const nextDay = useGame((st) => st.nextDay)
  const setPanel = useGame((st) => st.setPanel)
  const profit = s.earned + s.tips - s.spent - (s.rent || 0)
  return (
    <div className="overlay">
      <div className="modal summary">
        <div className="summary-moon">🌙</div>
        <h2>Day {day} — Shutter Down!</h2>
        <div className="summary-grid">
          <div><span>Customers served</span><b>{s.served}</b></div>
          <div><span>Walked away angry</span><b className="bad">{s.lost}</b></div>
          <div><span>Tamashas (scenes made) 😤</span><b className="bad">{s.scenes || 0}</b></div>
          <div><span>Sales</span><b className="good">+₹{s.earned}</b></div>
          <div><span>Tips</span><b className="good">+₹{s.tips}</b></div>
          <div><span>Spent at Mandi</span><b className="bad">−₹{s.spent}</b></div>
          <div><span>Rent (Seth ji)</span><b className="bad">−₹{s.rent || 0}</b></div>
          <div className="total"><span>Today’s profit</span><b className={profit >= 0 ? 'good' : 'bad'}>{profit >= 0 ? '+' : '−'}₹{Math.abs(profit)}</b></div>
          <div className="total"><span>Galla (cash)</span><b>₹{money}</b></div>
        </div>
        <p className="hint">Tomorrow’s rent: ₹{60 + day * 10}. New dealer rates every morning.</p>
        <div className="title-actions">
          <button className="big-btn ghost" onClick={() => setPanel('dealers')}>🚚 Restock first</button>
          <button className="big-btn" onClick={() => { sfx.bell(); nextDay() }}>☀️ Start Day {day + 1}</button>
        </div>
      </div>
    </div>
  )
}

export function GameOverScreen() {
  const newGame = useGame((s) => s.newGame)
  const day = useGame((s) => s.day)
  const best = useGame((s) => s.bestDay)
  return (
    <div className="overlay">
      <div className="modal summary">
        <div className="summary-moon">😵</div>
        <h2>Dukaan Band!</h2>
        <p>Seth ji came for rent and the galla was empty. Your Deluxe Shop lasted <b>{day}</b> day{day > 1 ? 's' : ''}.</p>
        <p>Best day’s earnings: <b>₹{best}</b></p>
        <div className="title-actions">
          <button className="big-btn" onClick={newGame}>🔁 Phir se shuru karo</button>
        </div>
      </div>
    </div>
  )
}

export function PauseScreen() {
  const toggle = useGame((s) => s.togglePause)
  return (
    <div className="overlay" onClick={toggle}>
      <div className="modal summary small">
        <h2>⏸ Chai break</h2>
        <p>Shortcuts: <b>1–7</b> pick item · <b>B</b> brew · <b>Space</b> serve · <b>C</b> clear tray · <b>M</b> mandi · <b>P</b> pause</p>
        <button className="big-btn" onClick={(e) => { e.stopPropagation(); toggle() }}>▶ Resume</button>
      </div>
    </div>
  )
}
