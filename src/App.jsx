import { useEffect } from 'react'
import Scene from './components/Scene'
import { useGame } from './store'
import { ITEMS, ITEM_ORDER } from './data'
import HUD from './ui/HUD'
import ItemBar from './ui/ItemBar'
import MarketPanel from './ui/MarketPanel'
import { TitleScreen, DayEndScreen, GameOverScreen, PauseScreen } from './ui/Screens'
import Toasts from './ui/Toasts'
import RadioWidget from './ui/RadioWidget'
import TapriTV from './ui/TapriTV'

export default function App() {
  const phase = useGame((s) => s.phase)
  const panel = useGame((s) => s.panel)

  useEffect(() => { useGame.getState().initAuth() }, [])

  // keyboard shortcuts: 1-7 pick items, B brew, Space serve first ready customer, C clear tray, M market, P pause
  useEffect(() => {
    const onKey = (e) => {
      const s = useGame.getState()
      if (e.key === 'Escape') { if (s.panel) s.setPanel(null); else s.togglePause(); return }
      if (s.phase !== 'playing' || s.panel) {
        if (e.key.toLowerCase() === 'p') s.togglePause()
        return
      }
      const item = ITEM_ORDER.find((k) => ITEMS[k].key === e.key)
      if (item) return s.addToTray(item)
      const k = e.key.toLowerCase()
      if (k === 'b') s.brew()
      if (k === 'c') s.clearTray()
      if (k === 'm') s.setPanel('dealers')
      if (k === 'p') s.togglePause()
      if (e.code === 'Space') {
        e.preventDefault()
        const c = s.customers.find((x) => x.state === 'waiting' && s.canServe(x))
        if (c) s.serve(c.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="app">
      <Scene />
      {phase !== 'title' && <HUD />}
      {phase !== 'title' && <RadioWidget />}
      {phase !== 'title' && <TapriTV />}
      {(phase === 'playing' || phase === 'paused') && <ItemBar />}
      {panel && <MarketPanel />}
      {phase === 'title' && <TitleScreen />}
      {phase === 'dayEnd' && !panel && <DayEndScreen />}
      {phase === 'gameover' && <GameOverScreen />}
      {phase === 'paused' && !panel && <PauseScreen />}
      <Toasts />
      <div className="credit">
        Made by <a href="https://akshaymaru.xyz" target="_blank" rel="noopener noreferrer">Akshay Maru</a> · <a href="https://akshaymaru.xyz" target="_blank" rel="noopener noreferrer">akshaymaru.xyz</a>
      </div>
    </div>
  )
}
