import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { music } from '../music'
import { useGame } from '../store'

// Real songs from YouTube / YouTube Music via YouTube's official embedded player.
// YouTube's rules require the player to stay visible (at least 200×200) — so it lives on a little
// "Tapri TV" in the corner instead of playing hidden in the background.

export const PRESETS = [
  // record labels block embedding on some songs; this one embeds well, so it's the default
  { name: 'Saregama Carvaan Classics (40s–70s)', list: 'PLIO7o3VwD0X_hglBI3zHjZQW6GOJT30Vy' },
  { name: 'Evergreen 60s Legends (some songs skip)', list: 'PLAnYN035yx49I16dQR5QTUYYVFSG4skiq' },
]
const LINK_KEY = 'deluxe-yt-link-v2'
const HIDE_KEY = 'deluxe-tv-hidden'

// Accepts youtube.com / music.youtube.com / youtu.be links, a playlist link, or a bare video/playlist id
export function parseYouTube(input) {
  const s = (input || '').trim()
  if (!s) return null
  if (/^(PL|OL|RD|UU|LL|FL)[\w-]{10,}$/.test(s)) return { list: s }
  if (/^[\w-]{11}$/.test(s)) return { video: s }
  let url
  try { url = new URL(s.startsWith('http') ? s : `https://${s}`) } catch { return null }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)youtube-nocookie\.com$/.test(url.hostname)) return null
  const list = url.searchParams.get('list') || undefined
  let video = url.searchParams.get('v') || undefined
  if (url.hostname.endsWith('youtu.be')) video = url.pathname.slice(1).split('/')[0] || undefined
  const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/)
  if (m) video = m[1]
  if (!list && !video) return null
  return { list, video }
}

let apiPromise = null
function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT) }
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    tag.onerror = () => { apiPromise = null; reject(new Error('offline')) }
    document.head.appendChild(tag)
  })
  return apiPromise
}

const subscribe = (fn) => music.subscribe(fn)
const snap = () => `${music.source}|${music.enabled}|${music.playing}|${music.ytTitle}`

export default function TapriTV() {
  useSyncExternalStore(subscribe, snap)
  const toast = useGame((s) => s.toast)
  const holder = useRef()
  const player = useRef(null)
  const [status, setStatus] = useState('idle') // idle | loading | ready | error
  const [link, setLink] = useState(() => { try { return localStorage.getItem(LINK_KEY) || PRESETS[0].list } catch { return PRESETS[0].list } })
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(false)
  const errors = useRef(0)
  // YouTube doesn't allow its player to keep playing while hidden, so hiding the TV pauses the song
  const [hidden, setHiddenState] = useState(() => { try { return localStorage.getItem(HIDE_KEY) === '1' } catch { return false } })
  const hiddenRef = useRef(hidden)
  const setHidden = (v) => {
    hiddenRef.current = v
    setHiddenState(v)
    try { localStorage.setItem(HIDE_KEY, v ? '1' : '0') } catch { /* storage blocked */ }
    const p = player.current
    if (v) p?.pauseVideo?.()
    else if (music.enabled && music.playing) p?.playVideo?.()
  }
  const active = music.source === 'youtube'

  // create the player once YouTube mode is on and the game has started
  useEffect(() => {
    if (!active || !music.playing || player.current) return
    let cancelled = false
    setStatus('loading')
    loadApi().then((YT) => {
      if (cancelled || !holder.current) return
      const target = parseYouTube(link) || { list: PRESETS[0].list }
      // Build the embed iframe ourselves (the API refuses a playlist-only player without a video id)
      const params = new URLSearchParams({
        enablejsapi: '1', autoplay: '1', playsinline: '1', rel: '0', modestbranding: '1',
        origin: window.location.origin,
      })
      if (target.list) params.set('list', target.list)
      const el = document.createElement('iframe')
      el.src = `https://www.youtube.com/embed/${target.video || 'videoseries'}?${params}`
      el.allow = 'autoplay; encrypted-media; picture-in-picture'
      el.title = 'Tapri TV'
      el.style.cssText = 'width:100%;height:100%;border:0'
      holder.current.innerHTML = ''
      holder.current.appendChild(el)
      player.current = new YT.Player(el, {
        events: {
          onReady: (e) => {
            setStatus('ready')
            e.target.setVolume(music.ytVolume())
            if (target.list) e.target.setShuffle(true)
            if (music.enabled && !hiddenRef.current) e.target.playVideo()
            music.yt = {
              play: () => { if (hiddenRef.current) setHidden(false); e.target.playVideo() },
              pause: () => e.target.pauseVideo(),
              next: () => { e.target.getPlaylist()?.length ? e.target.nextVideo() : e.target.seekTo(0) },
              setVolume: (v) => e.target.setVolume(v),
            }
          },
          onStateChange: (e) => {
            if (e.data === 1) { // playing
              errors.current = 0
              const t = e.target.getVideoData()?.title
              if (t) music.setYtTitle(t)
              if (music.source !== 'youtube' || !music.enabled || hiddenRef.current) e.target.pauseVideo()
            }
          },
          onError: (e) => {
            // 101/150 = the owner doesn't allow embedding; 100 = removed. Skip ahead.
            errors.current++
            if (errors.current > 25) { setStatus('error'); return }
            if (e.target.getPlaylist()?.length) {
              setStatus('ready')
              music.setYtTitle('skipping a song the label won’t allow here…')
              setTimeout(() => e.target.nextVideo(), 500)
            } else {
              setStatus('error')
              toast('This song’s owner blocks playing it inside other sites — try another link', 'bad')
            }
          },
        },
      })
    }).catch((err) => { console.warn('Tapri TV:', err); setStatus('error') })
    return () => { cancelled = true }
  }, [active, music.playing, link]) // eslint-disable-line react-hooks/exhaustive-deps

  // pause when switching away
  useEffect(() => { if (!active) player.current?.pauseVideo?.() }, [active])

  const load = (value) => {
    const parsed = parseYouTube(value)
    if (!parsed) { toast('That doesn’t look like a YouTube / YouTube Music link', 'bad'); return }
    try { localStorage.setItem(LINK_KEY, value) } catch { /* storage blocked */ }
    setLink(value)
    setEditing(false)
    setDraft('')
    errors.current = 0
    music.setYtTitle('')
    const p = player.current
    if (p?.loadPlaylist && parsed.list) p.loadPlaylist({ listType: 'playlist', list: parsed.list, index: 0 })
    else if (p?.loadVideoById && parsed.video) p.loadVideoById(parsed.video)
    setStatus(p ? 'ready' : 'loading')
    toast('📺 Tapri TV: new channel tuned!', 'good')
  }

  if (!active) return null
  return (
    <div className={`tv ${hidden ? 'hidden' : ''}`}>
      {hidden && (
        <button className="tv-show" onClick={() => setHidden(false)} title="Show Tapri TV and resume the song">
          📺 Show TV <small>(song paused)</small>
        </button>
      )}
      <div className="tv-top">
        <span className="tv-name">📺 Tapri TV</span>
        <button onClick={() => setEditing((v) => !v)} title="Change songs">🔗</button>
        <button onClick={() => { setEditing(false); setHidden(true) }} title="Hide TV (pauses the song)">➖</button>
        <button onClick={() => music.setSource('tapri')} title="Turn off TV (built-in radio)">✕</button>
      </div>
      <div className="tv-screen">
        <div ref={holder} className="tv-player" />
        {status !== 'ready' && (
          <div className="tv-static">
            {status === 'error' ? 'Signal nahi aa raha… check internet, or try another link 🔗' : 'Tuning…'}
          </div>
        )}
      </div>
      {editing && (
        <div className="tv-links">
          {PRESETS.map((p) => (
            <button key={p.list} onClick={() => load(p.list)}>{p.name}</button>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); load(draft) }}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Paste a YouTube / YT Music song or playlist link"
              onKeyDown={(e) => e.stopPropagation()}
            />
            <button type="submit">Play</button>
          </form>
        </div>
      )}
    </div>
  )
}
