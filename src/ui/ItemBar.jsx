import { useGame } from '../store'
import { ITEMS, ITEM_ORDER } from '../data'

export default function ItemBar() {
  const stock = useGame((s) => s.stock)
  const menu = useGame((s) => s.menu)
  const tray = useGame((s) => s.tray)
  const kits = useGame((s) => s.chaiKit)
  const brewing = useGame((s) => s.brewing)
  const add = useGame((s) => s.addToTray)
  const remove = useGame((s) => s.removeFromTray)
  const clear = useGame((s) => s.clearTray)
  const brew = useGame((s) => s.brew)
  const setPanel = useGame((s) => s.setPanel)
  const trayItems = Object.entries(tray)

  return (
    <div className="bottom">
      <div className="tray">
        <span className="tray-label">🍽️ Tray</span>
        {trayItems.length === 0 && <span className="tray-empty">Pick items below (keys 1–7), then hit Serve on a customer</span>}
        {trayItems.map(([k, v]) => (
          <button key={k} className="tray-chip" onClick={() => remove(k)} title="Click to put back">
            {ITEMS[k].emoji} ×{v}
          </button>
        ))}
        {trayItems.length > 0 && <button className="tray-clear" onClick={clear}>Clear (C)</button>}
      </div>

      <div className="itembar">
        <button className={`brew ${brewing ? 'on' : ''} ${kits === 0 && !brewing ? 'empty' : ''}`} onClick={brew} title="Brew chai (B)">
          <div className="brew-ring" style={{ '--p': brewing ? brewing.t / brewing.dur : 0 }}>
            <span>🫖</span>
          </div>
          <div className="brew-text">
            <b>{brewing ? 'Ubal raha hai…' : 'Brew Chai'}</b>
            <small>🥛 {kits} kit{kits === 1 ? '' : 's'} · B</small>
          </div>
        </button>

        {ITEM_ORDER.filter((k) => menu.includes(k)).map((k) => {
          const it = ITEMS[k]
          const out = stock[k] <= 0
          const low = stock[k] > 0 && stock[k] <= 3
          return (
            <button key={k} className={`item ${out ? 'out' : ''} ${low ? 'low' : ''}`} onClick={() => add(k)}>
              <span className="item-key">{it.key}</span>
              <span className="item-emoji">{it.emoji}</span>
              <span className="item-name">{it.name}</span>
              <span className="item-meta">₹{it.price} · <b>{stock[k]}</b> left</span>
            </button>
          )
        })}
        <button className="item add" onClick={() => setPanel('dealers')} title="Buy new items from dealers">
          <span className="item-emoji">➕</span>
          <span className="item-name">More stock</span>
          <span className="item-meta">Mandi (M)</span>
        </button>
      </div>
    </div>
  )
}
