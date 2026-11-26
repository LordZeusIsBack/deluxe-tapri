import { useState } from 'react'
import { useGame } from '../store'
import { DAY_LENGTH } from '../data'
import { clockLabel } from '../components/time'
import { setMuted, isMuted, sfx } from '../audio'

export default function HUD() {
  const money = useGame((s) => s.money)
  const day = useGame((s) => s.day)
  const rep = useGame((s) => s.reputation)
  const time = useGame((s) => s.time)
  const setPanel = useGame((s) => s.setPanel)
  const togglePause = useGame((s) => s.togglePause)
  const deliveries = useGame((s) => s.deliveries.length)
  const [muted, setM] = useState(isMuted())
  const stars = Math.round(rep / 20)

  return (
    <div className="hud">
      <div className="brand">
        <span className="brand-badge">पान</span>
        <div>
          <div className="brand-name">DELUXE SHOP</div>
          <div className="brand-sub">Day {day} · {clockLabel(Math.min(time, DAY_LENGTH))}</div>
        </div>
      </div>

      <div className="daybar" title="Shop closes at 10 PM">
        <div style={{ width: `${Math.min(100, (time / DAY_LENGTH) * 100)}%` }} />
        <span>{time >= DAY_LENGTH ? 'Shutter down… last customers' : '☀️ → 🌙'}</span>
      </div>

      <div className="stats">
        <div className="pill money" key={money}>₹{money.toLocaleString('en-IN')}</div>
        <div className="pill rep" title={`Reputation ${Math.round(rep)}/100`}>
          {'★'.repeat(stars)}<span className="dim">{'★'.repeat(5 - stars)}</span>
        </div>
        <button className="btn mandi" onClick={() => { sfx.click(); setPanel('dealers') }}>
          🚚 Mandi {deliveries > 0 && <span className="badge">{deliveries}</span>}
        </button>
        <button className="btn" onClick={() => { sfx.click(); setPanel('upgrades') }}>🛠️ Upgrades</button>
        <button className="btn icon" onClick={() => { const m = !muted; setMuted(m); setM(m) }} title="Sound">{muted ? '🔇' : '🔊'}</button>
        <button className="btn icon" onClick={togglePause} title="Pause (P)">⏸</button>
      </div>
    </div>
  )
}
