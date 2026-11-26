import { useState } from 'react'
import { useGame } from '../store'
import { DEALERS, UPGRADES, ITEMS } from '../data'
import { sfx } from '../audio'

export default function MarketPanel() {
  const panel = useGame((s) => s.panel)
  const setPanel = useGame((s) => s.setPanel)
  const money = useGame((s) => s.money)
  const phase = useGame((s) => s.phase)

  return (
    <div className="overlay" onClick={() => setPanel(null)}>
      <div className="modal market" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="tabs">
            <button className={panel === 'dealers' ? 'active' : ''} onClick={() => { sfx.click(); setPanel('dealers') }}>🚚 Mandi (Dealers)</button>
            <button className={panel === 'upgrades' ? 'active' : ''} onClick={() => { sfx.click(); setPanel('upgrades') }}>🛠️ Upgrades</button>
          </div>
          <div className="pill money">₹{money.toLocaleString('en-IN')}</div>
          <button className="close" onClick={() => setPanel(null)}>✕</button>
        </div>
        {phase === 'playing' && <div className="paused-note">⏸ Time is paused while you shop</div>}
        {panel === 'dealers' ? <Dealers /> : <Upgrades />}
      </div>
    </div>
  )
}

function StockStrip() {
  const stock = useGame((s) => s.stock)
  const kits = useGame((s) => s.chaiKit)
  return (
    <div className="stock-strip">
      <span>In shop:</span>
      <b>🥛 {kits} kits</b>
      {Object.entries(stock).map(([k, v]) => (
        <b key={k} className={v === 0 ? 'zero' : ''}>{ITEMS[k].emoji} {v}</b>
      ))}
    </div>
  )
}

function Dealers() {
  const day = useGame((s) => s.day)
  const [sel, setSel] = useState(DEALERS[0].id)
  const dealer = DEALERS.find((d) => d.id === sel)
  return (
    <>
      <StockStrip />
      <div className="dealers">
        <div className="dealer-list">
          {DEALERS.map((d) => {
            const locked = d.unlockDay && day < d.unlockDay
            return (
              <button key={d.id} className={`dealer-card ${sel === d.id ? 'active' : ''} ${locked ? 'locked' : ''}`} onClick={() => { sfx.click(); setSel(d.id) }}>
                <span className="dealer-face" style={{ background: d.color }}>{d.emoji}</span>
                <span>
                  <b>{d.name}</b>
                  <small>{locked ? `🔒 Opens on Day ${d.unlockDay}` : d.tagline}</small>
                </span>
              </button>
            )
          })}
        </div>
        <DealerOffers dealer={dealer} />
      </div>
    </>
  )
}

function DealerOffers({ dealer }) {
  const day = useGame((s) => s.day)
  const money = useGame((s) => s.money)
  const market = useGame((s) => s.market)
  const prev = useGame((s) => s.prevMarket)
  const buy = useGame((s) => s.buy)
  const locked = dealer.unlockDay && day < dealer.unlockDay

  return (
    <div className="offers">
      <div className="offers-head" style={{ background: dealer.color }}>
        <span className="dealer-face big">{dealer.emoji}</span>
        <div>
          <h3>{dealer.name}</h3>
          <p>“{dealer.tagline}”</p>
        </div>
      </div>
      {locked && <div className="locked-msg">🔒 This dealer only supplies shops that survive till Day {dealer.unlockDay}. Keep hustling!</div>}
      {!locked && dealer.offers.map((o) => {
        const offerLocked = o.unlockDay && day < o.unlockDay
        const mult = market[o.id] || 1
        const price = Math.round(o.base * mult)
        const p = prev[o.id]
        const trend = p ? (mult > p + 0.02 ? 'up' : mult < p - 0.02 ? 'down' : 'flat') : 'flat'
        const sellItem = Object.keys(o.gives).find((k) => ITEMS[k])
        const units = Object.values(o.gives)[0]
        const unitCost = sellItem ? price / units : null
        const margin = sellItem ? ITEMS[sellItem].price - unitCost : null
        return (
          <div key={o.id} className={`offer ${offerLocked ? 'locked' : ''}`}>
            <div className="offer-info">
              <b>{o.label}</b>
              <small>
                {offerLocked ? `🔒 Day ${o.unlockDay}` : (
                  <>
                    {o.note && <>{o.note}{sellItem ? " · " : ""}</>}
                    {sellItem && <>₹{unitCost.toFixed(1)}/unit · sells ₹{ITEMS[sellItem].price} · <span className={margin > 0 ? 'good' : 'bad'}>margin ₹{margin.toFixed(1)}</span></>}
                  </>
                )}
              </small>
            </div>
            <div className={`trend ${trend}`}>{trend === 'up' ? '▲' : trend === 'down' ? '▼' : '•'} {Math.round((mult - 1) * 100)}%</div>
            <button className="buy" disabled={offerLocked || money < price} onClick={() => buy(dealer.id, o.id)}>
              ₹{price}
            </button>
          </div>
        )
      })}
      <p className="hint">💡 Rates change every day. Stock up when the arrow is green ▼.</p>
    </div>
  )
}

function Upgrades() {
  const owned = useGame((s) => s.upgrades)
  const money = useGame((s) => s.money)
  const buyUpgrade = useGame((s) => s.buyUpgrade)
  return (
    <div className="upgrades">
      {UPGRADES.map((u) => (
        <div key={u.id} className={`upgrade ${owned[u.id] ? 'owned' : ''}`}>
          <span className="up-emoji">{u.emoji}</span>
          <div>
            <b>{u.name}</b>
            <small>{u.desc}</small>
          </div>
          {owned[u.id] ? <span className="owned-tag">✓ Installed</span> : (
            <button className="buy" disabled={money < u.cost} onClick={() => buyUpgrade(u.id)}>₹{u.cost}</button>
          )}
        </div>
      ))}
    </div>
  )
}
