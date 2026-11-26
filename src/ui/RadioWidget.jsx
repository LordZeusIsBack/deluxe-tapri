import { useSyncExternalStore, useState, useRef } from 'react'
import { useGame } from '../store'
import { music } from '../music'

const subscribe = (fn) => music.subscribe(fn)
const snap = () => `${music.enabled}|${music.label}|${music.volume}|${music.boost}|${music.songCount}|${music.source}`

export default function RadioWidget() {
  useSyncExternalStore(subscribe, snap)
  const [open, setOpen] = useState(false)
  const fileRef = useRef()
  const toast = useGame((s) => s.toast)
  const onPick = async (e) => {
    const n = await music.addFiles(e.target.files)
    e.target.value = ''
    toast(n ? `🎶 ${n} song${n > 1 ? 's' : ''} added to the tapri radio!` : 'Those files aren’t audio — pick MP3/M4A/WAV files', n ? 'good' : 'bad')
  }
  const on = music.enabled && music.playing
  return (
    <div className={`radio ${on ? 'on' : ''}`}>
      <button className="radio-btn" onClick={() => music.toggle()} title={on ? 'Music off' : 'Music on'}>
        {on ? '🎵' : '🔈'}
      </button>
      <div className="radio-track" onClick={() => setOpen((o) => !o)} title="Volume">
        <div className={on ? 'marquee' : ''}><span>{on ? music.label || 'Tuning…' : 'Radio band hai'}</span></div>
      </div>
      {on && <div className="eq"><i /><i /><i /><i /></div>}
      <button className="radio-btn" onClick={() => music.next()} title="Next song">⏭</button>
      <button className="radio-btn add" onClick={() => fileRef.current?.click()} title="Add your own Hindi songs (MP3) from your computer">➕ Songs</button>
      <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" multiple hidden onChange={onPick} />
      <div className="radio-src">
        <button className={music.source === 'youtube' ? 'on' : ''} onClick={() => music.setSource('youtube')} title="Real songs from YouTube / YouTube Music">📺 YouTube</button>
        <button className={music.source === 'tapri' ? 'on' : ''} onClick={() => music.setSource('tapri')} title="Built-in retro tunes">📻 Tapri tunes</button>
        <button className={music.source === 'mine' ? 'on' : ''} onClick={() => (music.songCount ? music.setSource('mine') : fileRef.current?.click())} title="Your own song files">🎶 Mine{music.songCount ? ` (${music.songCount})` : ''}</button>
      </div>
      {open && music.songCount > 0 && (
        <div className="radio-songs">
          🎶 {music.songCount} song{music.songCount > 1 ? 's' : ''} in your playlist
          <button onClick={() => music.clearSongs()}>Remove all</button>
        </div>
      )}
      {open && (
        <input
          className="radio-vol"
          type="range" min="0" max="0.5" step="0.01"
          value={music.volume}
          onChange={(e) => music.setVolume(parseFloat(e.target.value))}
        />
      )}
    </div>
  )
}
