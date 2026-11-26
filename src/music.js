// Retro Bollywood-style background music, made entirely in WebAudio:
// tabla theka, tanpura drone, male/female playback singers, harmonium / string-section / mandolin,
// all through an "old transistor radio" filter with vinyl crackle.
// Every song is an original, procedurally composed tune — not a recording of any real film song.
//
// Want real songs? Drop your own .mp3/.ogg/.m4a files into src/music/ and they'll play instead.
import { getAudioCtx } from './audio'

const userTracks = Object.entries(
  import.meta.glob('./music/*.{mp3,ogg,m4a,wav}', { eager: true, query: '?url', import: 'default' }),
).map(([path, url]) => ({ title: decodeURIComponent(path.split('/').pop().replace(/\.[^.]+$/, '')), url }))

const SCALES = {
  Bhairavi: [0, 1, 3, 5, 7, 8, 10],
  Khamaj: [0, 2, 4, 5, 7, 9, 10],
  Yaman: [0, 2, 4, 6, 7, 9, 11],
  Kafi: [0, 2, 3, 5, 7, 9, 10],
  Bilawal: [0, 2, 4, 5, 7, 9, 11],
  Pilu: [0, 2, 3, 5, 7, 8, 11],
}
const TITLES = [
  'Chai Ki Pyaali', 'Tapri Pe Milna Sajna', 'Galla Bhar Do Balma', 'Barsaat Aur Bun Maska', 'Paan Banarasi Pyaar',
  'Kadak Hai Zindagi', 'Udhaar Mat Maango Ji', 'Raat Ki Rani, Dukaan Ki Raani', 'Mera Dil Cutting Chai', 'Nukkad Pe Chaand',
  'O Seth Ji, Kiraya Kam Karo', 'Doodhwale Ki Ghanti', 'Ek Sutta, Do Dil', 'Gali Mein Aaj Chaand Nikla Bhaiya',
]
const LEADS = ['harmonium', 'strings', 'mandolin'] // no flute

// Sung syllables (onset consonant + vowel) — vocalese in a Hindi-film style: "aa", "na", "re", "dil", "pyaa"…
const SYLLABLES = [
  ['', 'a'], ['n', 'a'], ['r', 'e'], ['j', 'a'], ['d', 'i'], ['m', 'a'], ['s', 'a'], ['h', 'o'], ['y', 'e'],
  ['t', 'u'], ['p', 'a'], ['l', 'a'], ['k', 'i'], ['b', 'a'], ['', 'o'], ['m', 'e'], ['n', 'a'], ['r', 'a'], ['s', 'o'], ['d', 'i'],
]
// formant frequencies / relative gains (male voice; female voice is scaled up)
const VOWELS = {
  a: [[730, 1], [1090, 0.5], [2440, 0.28]],
  e: [[530, 1], [1840, 0.45], [2480, 0.3]],
  i: [[300, 1], [2200, 0.4], [2950, 0.3]],
  o: [[570, 1], [840, 0.55], [2410, 0.2]],
  u: [[330, 1], [870, 0.4], [2240, 0.15]],
}
const ONSET = { n: 'nasal', m: 'nasal', l: 'liquid', r: 'liquid', y: 'liquid', s: 'fric', j: 'fric', h: 'breath', d: 'stop', t: 'stop', p: 'stop', k: 'stop', b: 'stop', '': 'none' }
const STOP_FREQ = { d: 2500, t: 3200, p: 700, k: 1800, b: 500 }

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)

// ---------- composition ----------
function compose(seed) {
  const R = mulberry(seed)
  const pick = (a) => a[Math.floor(R() * a.length)]
  const scaleName = pick(Object.keys(SCALES))
  const scale = SCALES[scaleName]
  const taal = R() < 0.65 ? 'keherwa' : 'dadra'
  const L = taal === 'keherwa' ? 8 : 6 // eighths per bar
  const bpm = taal === 'keherwa' ? 88 + Math.floor(R() * 24) : 150 + Math.floor(R() * 30) // dadra counted in eighths
  const eighth = taal === 'keherwa' ? 60 / bpm / 2 : 60 / bpm
  const root = 52 + Math.floor(R() * 6) // E3..A3 — keeps both singers in a comfortable range
  const lead = pick(LEADS) // instrument for intro / interludes
  const inter = pick(LEADS.filter((l) => l !== lead))
  // playback singers: mostly a male–female duet, sometimes a solo
  const form = R()
  const v1 = form < 0.6 ? 'voiceM' : form < 0.8 ? 'voiceF' : 'voiceM'
  const v2 = form < 0.6 ? 'voiceF' : form < 0.8 ? 'voiceF' : 'voiceM'
  const rhythms = L === 8
    ? [[2, 1, 1, 2, 2], [1, 1, 1, 1, 4], [3, 1, 2, 2], [2, 2, 2, 2], [4, 2, 2], [1, 1, 2, 4], [2, 1, 1, 4]]
    : [[3, 3], [2, 1, 3], [1, 1, 1, 3], [3, 2, 1], [2, 2, 2], [1, 2, 3]]
  const toMidi = (deg) => {
    const o = Math.floor(deg / 7)
    return root + 12 + o * 12 + scale[((deg % 7) + 7) % 7]
  }

  // a 2-bar phrase as [{off, len, deg|null}]
  function phrase(startDeg, lo, hi, cadence) {
    const notes = []
    let deg = startDeg
    for (let bar = 0; bar < 2; bar++) {
      const rh = pick(rhythms)
      let off = bar * L
      rh.forEach((len, i) => {
        const last = bar === 1 && i === rh.length - 1
        const step = pick([-2, -1, -1, -1, 0, 1, 1, 1, 2, 3, -3])
        deg = Math.max(lo, Math.min(hi, deg + step))
        if (last) deg = cadence
        const syl = last || len >= 4 ? pick([['', 'a'], ['', 'o'], ['n', 'a'], ['r', 'e'], ['h', 'o']]) : pick(SYLLABLES)
        notes.push({ off, len, deg: !last && R() < 0.08 ? null : deg, syl })
        off += len
      })
    }
    return notes
  }
  const A = phrase(2, -1, 7, 0)
  const A2 = A.map((n, i) => (i < A.length - 2 ? n : { ...n, deg: n.deg === null ? null : n.deg + (i === A.length - 1 ? 4 : 1) }))
  const B = phrase(5, 3, 11, 4)
  const C = phrase(7, 2, 10, 0)
  const verse = [A, A2, B, C] // 8 bars

  // song form → list of bars, each with its melody notes and the instrument playing them
  const bars = []
  const pushPhrase = (ph, inst, octave = 0, sparse = false) => {
    for (let b = 0; b < 2; b++) {
      bars.push({ inst, notes: ph.filter((n) => Math.floor(n.off / L) === b && (!sparse || n.len >= 2)).map((n) => ({ ...n, off: n.off - b * L, deg: n.deg === null ? null : n.deg + octave * 7 })) })
    }
  }
  pushPhrase(A, lead, 0, true) // intro: instruments state the theme
  pushPhrase(B, inter, 0, true)
  verse.forEach((p) => pushPhrase(p, v1)) // first singer
  pushPhrase(B, inter, 1) // instrumental interlude, an octave up
  pushPhrase(A2, lead, 1)
  verse.forEach((p) => pushPhrase(p, v2)) // second singer answers
  pushPhrase(C, inter, 1)
  pushPhrase(A, v1) // both come back for the mukhda
  pushPhrase(A2, v2)
  bars.push({ inst: v2, notes: [{ off: 0, len: L, deg: 0, syl: ['', 'a'] }], outro: true })

  const year = 1955 + Math.floor(R() * 18)
  return {
    title: `${pick(TITLES)} (${year})`,
    raag: scaleName, taal, L, eighth, root, scale, bars, toMidi, lead,
    singers: v1 === v2 ? (v1 === 'voiceM' ? 'male solo' : 'female solo') : 'duet',
  }
}

// ---------- songs the player picks from their computer (kept in IndexedDB) ----------
const DB_NAME = 'deluxe-shop-music'
const STORE = 'songs'
function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function dbAll() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE).objectStore(STORE).getAll()
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function dbAdd(rec) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).add(rec)
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
}
async function dbClear() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).clear()
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
}
const titleOf = (name) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')

// ---------- engine ----------
class Music {
  constructor() {
    this.enabled = true
    this.volume = 0.16
    this.boost = false
    this.playing = false
    this.track = ''
    this.listeners = new Set()
    this.seed = Math.floor(Math.random() * 1e6)
    this.uploaded = []
    this.userIndex = 0
    this.loadSaved()
    // where the music comes from: 'youtube' (Tapri TV), 'tapri' (built-in tunes) or 'mine' (your files)
    let saved = null
    try { saved = localStorage.getItem('deluxe-music-source') } catch { /* storage blocked */ }
    this.source = saved || 'youtube'
    this.yt = null // set by the Tapri TV component: { play, pause, next, setVolume, title }
    this.ytTitle = ''
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  emit() { this.listeners.forEach((f) => f()) }
  get playlist() { return [...userTracks, ...this.uploaded] }
  get songCount() { return this.playlist.length }

  async loadSaved() {
    try {
      const recs = await dbAll()
      this.uploaded = recs.map((r) => ({ title: r.title, url: URL.createObjectURL(r.blob) }))
      this.userIndex = Math.floor(Math.random() * Math.max(1, this.playlist.length))
      // switch from generated tunes to the player's songs as soon as they're available
      if (this.uploaded.length && this.playing && !this.audioEl && this.source === 'mine') { this.stopSong(); this.playNext() }
      this.emit()
    } catch { /* IndexedDB unavailable (private mode) — generated music still works */ }
  }

  async addFiles(files) {
    const audio = [...files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|m4a|ogg|wav|aac|flac)$/i.test(f.name))
    if (!audio.length) return 0
    for (const f of audio) {
      const rec = { title: titleOf(f.name), blob: f }
      try { await dbAdd(rec) } catch { /* not persisted, still plays this session */ }
      this.uploaded.push({ title: rec.title, url: URL.createObjectURL(f) })
    }
    this.enabled = true
    this.setSource('mine')
    if (!this.playing) this.start()
    else { this.userIndex = userTracks.length + this.uploaded.length - audio.length; this.stopSong(); this.playNext() }
    this.applyVolume()
    this.emit()
    return audio.length
  }

  async clearSongs() {
    try { await dbClear() } catch { /* ignore */ }
    this.uploaded.forEach((u) => URL.revokeObjectURL(u.url))
    this.uploaded = []
    if (this.playing) { this.stopSong(); this.playNext() }
    this.emit()
  }

  ensureGraph() {
    if (this.master) return true
    const c = getAudioCtx()
    if (!c) return false
    this.c = c
    // old radio: band-limited, slightly saturated
    this.master = c.createGain()
    this.master.gain.value = 0
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600
    const shaper = c.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 1.6) }
    shaper.curve = curve
    this.bus = c.createGain(); this.bus.gain.value = 0.9
    this.bus.connect(hp).connect(lp).connect(shaper).connect(this.master).connect(c.destination)
    // short room reverb for that studio-era sound
    const conv = c.createConvolver()
    const len = c.sampleRate * 1.4
    const ir = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    conv.buffer = ir
    this.verb = c.createGain(); this.verb.gain.value = 0.25
    this.verb.connect(conv).connect(this.bus)
    return true
  }

  applyVolume(ramp = 0.6) {
    if (!this.master) return
    const v = this.enabled && !this.isYouTube ? this.volume * (this.boost ? 1.45 : 1) : 0
    const t = this.c.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(v, t, ramp / 3)
    if (this.audioEl && !this.routed) this.audioEl.volume = Math.min(1, v * 2)
  }

  get isYouTube() { return this.source === 'youtube' }
  get label() { return this.isYouTube ? (this.ytTitle ? `📺 ${this.ytTitle}` : '📺 Tapri TV — loading…') : this.track }
  ytVolume() { return Math.round(Math.min(100, this.volume * (this.boost ? 1.45 : 1) * 200)) }

  start() {
    if (this.playing) return
    if (!this.ensureGraph()) return
    this.playing = true
    this.applyVolume(1.5)
    this.startCrackle()
    if (this.isYouTube) this.yt?.play()
    else this.playNext()
    this.emit()
  }

  setSource(src) {
    if (src === this.source) return
    this.source = src
    try { localStorage.setItem('deluxe-music-source', src) } catch { /* storage blocked */ }
    if (src === 'youtube') {
      this.stopSong()
      if (this.playing && this.enabled) this.yt?.play()
    } else {
      this.yt?.pause()
      if (this.playing) { this.stopSong(); this.playNext() }
    }
    this.applyVolume()
    this.emit()
  }

  setYtTitle(t) { this.ytTitle = t; this.emit() }

  toggle() {
    this.enabled = !this.enabled
    if (this.enabled && !this.playing) this.start()
    this.applyVolume()
    if (this.isYouTube) this.enabled ? this.yt?.play() : this.yt?.pause()
    if (this.audioEl) this.enabled ? this.audioEl.play().catch(() => {}) : this.audioEl.pause()
    this.emit()
  }

  setVolume(v) { this.volume = v; this.applyVolume(0.2); this.yt?.setVolume(this.ytVolume()); this.emit() }
  setBoost(b) { this.boost = b; this.applyVolume(); this.yt?.setVolume(this.ytVolume()); this.emit() }

  next() {
    if (this.isYouTube) return this.yt?.next()
    if (!this.playing) return this.start()
    this.stopSong()
    this.playNext()
  }

  stopSong() {
    clearInterval(this.timer)
    this.timer = null
    if (this.drone) { this.drone.forEach((n) => { try { n.stop(this.c.currentTime + 0.3) } catch { /* already stopped */ } }); this.drone = null }
    if (this.audioEl) { this.audioEl.pause(); this.audioEl.src = ''; this.audioEl = null }
  }

  playNext() {
    if (this.isYouTube) return
    if (this.source === 'mine' && this.playlist.length) return this.playUserTrack()
    this.seed += 7919
    this.song = compose(this.seed)
    this.track = `📻 “${this.song.title}” — ${this.song.singers}, Raag ${this.song.raag}`
    this.emit()
    this.bar = 0
    this.step = 0
    this.prevVoice = null
    this.nextTime = this.c.currentTime + 0.2
    this.startDrone()
    this.timer = setInterval(() => this.schedule(), 40)
  }

  playUserTrack() {
    const list = this.playlist
    const tr = list[this.userIndex++ % list.length]
    const el = new Audio(tr.url)
    el.crossOrigin = 'anonymous'
    this.audioEl = el
    this.routed = false
    try {
      // through the radio filter + master volume
      this.c.createMediaElementSource(el).connect(this.bus)
      this.routed = true
    } catch { /* fall back to element volume */ }
    this.applyVolume(0.1)
    el.addEventListener('ended', () => { if (this.audioEl === el) { this.audioEl = null; this.playNext() } })
    if (this.enabled) el.play().catch(() => {})
    this.track = `📻 ${tr.title}`
    this.emit()
  }

  // ----- sequencer -----
  schedule() {
    const s = this.song
    // tab was in the background: don't fire a burst of overdue notes, just jump ahead
    if (this.nextTime < this.c.currentTime - 0.1) this.nextTime = this.c.currentTime + 0.05
    while (this.nextTime < this.c.currentTime + 0.25) {
      const bar = s.bars[this.bar]
      if (!bar) { this.stopSong(); setTimeout(() => this.playing && this.playNext(), 2200); return }
      const t = this.nextTime
      const intro = this.bar < 4
      this.tabla(t, this.step, s, intro && this.bar < 2, bar.outro)
      if (this.step === 0) this.bass(t, s, 0)
      if (this.step === Math.floor(s.L / 2) && !bar.outro) this.bass(t, s, 4)
      bar.notes.forEach((n) => {
        if (n.off === this.step && n.deg !== null) {
          const midi = s.toMidi(n.deg)
          if (bar.inst.startsWith('voice')) {
            this.voice(t, midi, n.len * s.eighth, bar.inst === 'voiceF', this.prevVoice, n.syl)
            this.prevVoice = midi
          } else this.note(bar.inst, t, midi, n.len * s.eighth, n.len)
        }
      })
      // strings sustain a soft pad under the verse
      if (this.step === 0 && !intro && bar.inst !== 'strings' && this.bar % 2 === 0) this.pad(t, s)
      this.nextTime += s.eighth * (this.step % 2 === 0 ? 1.04 : 0.96) // slight swing
      this.step++
      if (this.step >= s.L) { this.step = 0; this.bar++ }
    }
  }

  env(g, t, a, peak, dur, rel = 0.08) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + a)
    g.gain.setValueAtTime(peak, Math.max(t + a, t + dur - rel))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel)
  }

  vibrato(osc, t, dur, depthCents = 12, rate = 5.5, delay = 0.18) {
    if (dur < 0.35) return
    const c = this.c
    const lfo = c.createOscillator()
    const g = c.createGain()
    lfo.frequency.value = rate
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(depthCents, t + Math.min(dur, delay + 0.25))
    lfo.connect(g).connect(osc.detune)
    lfo.start(t); lfo.stop(t + dur + 0.2)
  }

  out(node, wet = true) {
    node.connect(this.bus)
    if (wet) node.connect(this.verb)
  }

  note(inst, t, midi, dur, lenSteps) {
    const c = this.c
    const f = mtof(midi)
    if (inst === 'harmonium') {
      const g = c.createGain()
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 2
      ;[[0, 'sawtooth'], [7, 'square'], [-5, 'sawtooth']].forEach(([det, type], i) => {
        const o = c.createOscillator()
        o.type = type; o.frequency.value = f * (i === 2 ? 0.5 : 1); o.detune.value = det
        this.vibrato(o, t, dur, 5, 6)
        o.connect(lp); o.start(t); o.stop(t + dur + 0.2)
      })
      this.env(g, t, 0.04, 0.09, dur)
      lp.connect(g); this.out(g)
    } else if (inst === 'strings') {
      const g = c.createGain()
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400
      ;[-9, 0, 8, 1200].forEach((det) => {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det
        this.vibrato(o, t, dur, 14, 6.2, 0.1)
        o.connect(lp); o.start(t); o.stop(t + dur + 0.4)
      })
      this.env(g, t, Math.min(0.18, dur * 0.4), 0.05, dur, 0.25)
      lp.connect(g); this.out(g)
    } else {
      // mandolin: tremolo-picked plucks — that unmistakable 60s film sound
      const reps = lenSteps >= 2 ? Math.max(1, Math.round(dur / 0.075)) : 1
      for (let i = 0; i < reps; i++) {
        const tt = t + i * (dur / reps)
        const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f * 2
        const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = f * 2; o2.detune.value = 6
        const g = c.createGain()
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000
        g.gain.setValueAtTime(0.0001, tt)
        g.gain.exponentialRampToValueAtTime(i === 0 ? 0.08 : 0.05, tt + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, tt + (reps > 1 ? 0.09 : 0.35))
        o.connect(lp); o2.connect(lp); lp.connect(g); this.out(g)
        o.start(tt); o2.start(tt); o.stop(tt + 0.4); o2.stop(tt + 0.4)
      }
    }
  }

  // ----- playback singer (formant synthesis) -----
  voice(t, midi, dur, female, prevMidi, syl = ['', 'a']) {
    const c = this.c
    const [cons, vowelKey] = syl
    const onset = ONSET[cons] || 'none'
    const shift = female ? 0 : -12
    const f = mtof(midi + shift)
    const from = prevMidi != null ? mtof(prevMidi + shift) : f * 0.94
    const fs = female ? 1.18 : 1 // formant scale
    const delay = onset === 'stop' ? 0.03 : onset === 'fric' ? 0.05 : 0
    const tv = t + delay
    const end = t + dur

    // glottal source: two slightly detuned saws, gliding from the previous note (meend) with delayed vibrato
    const src = c.createGain()
    ;[0, 9].forEach((det, i) => {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.detune.value = det
      o.frequency.setValueAtTime(from, tv)
      o.frequency.exponentialRampToValueAtTime(f, tv + Math.min(0.09, dur * 0.3))
      this.vibrato(o, tv, dur, female ? 32 : 26, female ? 6.2 : 5.6, 0.22)
      const g = c.createGain(); g.gain.value = i ? 0.45 : 1
      o.connect(g).connect(src)
      o.start(tv); o.stop(end + 0.25)
    })

    // vocal tract: three parallel formant band-passes, gliding in from the consonant shape
    const out = c.createGain()
    const target = VOWELS[vowelKey] || VOWELS.a
    const startShape = onset === 'nasal' ? [[260, 1], [cons === 'm' ? 1000 : 1600, 0.15], [2500, 0.08]]
      : onset === 'liquid' ? VOWELS.i : target
    target.forEach(([F, gain], i) => {
      const bp = c.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = [9, 12, 18][i]
      bp.frequency.setValueAtTime(startShape[i][0] * fs, tv)
      bp.frequency.linearRampToValueAtTime(F * fs, tv + 0.07)
      const g = c.createGain()
      g.gain.setValueAtTime(startShape[i][1], tv)
      g.gain.linearRampToValueAtTime(gain, tv + 0.07)
      src.connect(bp).connect(g).connect(out)
    })

    // loudness envelope (legato: release overlaps the next note)
    const peak = female ? 1.1 : 1.8
    out.gain.setValueAtTime(0.0001, tv)
    out.gain.exponentialRampToValueAtTime(peak * (onset === 'nasal' ? 0.6 : 1), tv + 0.04)
    if (onset === 'nasal') out.gain.linearRampToValueAtTime(peak, tv + 0.08)
    if (cons === 'r') { out.gain.setValueAtTime(peak * 0.35, tv + 0.03); out.gain.linearRampToValueAtTime(peak, tv + 0.06) }
    out.gain.setValueAtTime(peak, Math.max(tv + 0.08, end - 0.06))
    out.gain.exponentialRampToValueAtTime(0.0001, end + 0.14)
    this.out(out)

    // consonant noise: s/j/h hiss, d/t/p/k/b burst
    if (onset === 'fric' || onset === 'breath' || onset === 'stop') {
      const n = c.createBufferSource(); n.buffer = this.noiseBuf || (this.noiseBuf = this.makeNoise())
      const bp = c.createBiquadFilter()
      bp.type = onset === 'stop' ? 'bandpass' : cons === 's' ? 'highpass' : 'bandpass'
      bp.frequency.value = onset === 'stop' ? STOP_FREQ[cons] : cons === 's' ? 4500 : cons === 'j' ? 2600 : 1400
      const g = c.createGain()
      const len = onset === 'stop' ? 0.02 : 0.07
      const t0 = onset === 'breath' ? t : t + (onset === 'stop' ? 0.02 : 0)
      g.gain.setValueAtTime(onset === 'stop' ? 0.25 : 0.12, t0)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len)
      n.connect(bp).connect(g); this.out(g, false)
      n.start(t0); n.stop(t0 + len + 0.02)
    }
  }

  pad(t, s) {
    const c = this.c
    const dur = s.eighth * s.L * 2
    ;[0, 4].forEach((deg) => {
      const o = c.createOscillator(); o.type = 'sawtooth'
      o.frequency.value = mtof(s.toMidi(deg) - 12)
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900
      const g = c.createGain()
      this.env(g, t, 0.6, 0.012, dur, 0.5)
      o.connect(lp).connect(g); this.out(g)
      o.start(t); o.stop(t + dur + 0.6)
    })
  }

  bass(t, s, deg) {
    const c = this.c
    const o = c.createOscillator(); o.type = 'triangle'
    o.frequency.value = mtof(s.toMidi(deg) - 24)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
    o.connect(g); this.out(g, false)
    o.start(t); o.stop(t + 0.6)
  }

  startDrone() {
    const c = this.c
    const s = this.song
    this.drone = []
    ;[[0, 0.018], [7, 0.012], [12, 0.01], [-12, 0.016]].forEach(([semi, vol], i) => {
      const o = c.createOscillator(); o.type = 'sawtooth'
      o.frequency.value = mtof(s.root + semi)
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700
      const g = c.createGain(); g.gain.value = 0
      g.gain.setTargetAtTime(vol, c.currentTime, 1)
      // tanpura shimmer: slow amplitude pulsing, each string offset
      const lfo = c.createOscillator(); lfo.frequency.value = 0.35 + i * 0.07
      const lg = c.createGain(); lg.gain.value = vol * 0.5
      lfo.connect(lg).connect(g.gain)
      o.connect(lp).connect(g); this.out(g)
      o.start(); lfo.start()
      this.drone.push(o, lfo)
    })
  }

  // ----- tabla -----
  tabla(t, step, s, sparse, outro) {
    if (outro && step > 0) return
    const keherwa = ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na']
    const dadra = ['dha', 'dhi', 'na', 'dha', 'ti', 'na']
    const bol = (s.L === 8 ? keherwa : dadra)[step]
    if (sparse && step % 2) return
    const low = bol === 'dha' || bol === 'ge' || bol === 'dhi'
    const high = bol === 'dha' || bol === 'na' || bol === 'dhi'
    const accent = step === 0 ? 1.3 : 1
    if (low) this.bayan(t, accent, bol === 'ge')
    if (high) this.dayan(t, s, accent * (bol === 'dhi' ? 0.8 : 1))
    if (bol === 'ti' || bol === 'ka') this.click(t)
    // occasional fill
    if (step === s.L - 1 && Math.random() < 0.3) { this.dayan(t + s.eighth / 2, s, 0.7); this.click(t + s.eighth * 0.75) }
  }

  bayan(t, accent, glide) {
    const c = this.c
    const o = c.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(glide ? 75 : 95, t)
    o.frequency.exponentialRampToValueAtTime(glide ? 115 : 62, t + 0.25)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.42 * accent, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    o.connect(g); this.out(g, false)
    o.start(t); o.stop(t + 0.45)
  }

  dayan(t, s, accent) {
    const c = this.c
    const f = mtof(s.root + 12)
    ;[1, 2.02, 2.98].forEach((h, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * h
      const g = c.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime((0.12 / (i + 1)) * accent, t + 0.003)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 / (i + 1))
      o.connect(g); this.out(g)
      o.start(t); o.stop(t + 0.3)
    })
    this.click(t, 0.05)
  }

  click(t, vol = 0.06) {
    const c = this.c
    const n = c.createBufferSource(); n.buffer = this.noiseBuf || (this.noiseBuf = this.makeNoise())
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3500; bp.Q.value = 1.5
    const g = c.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    n.connect(bp).connect(g); this.out(g, false)
    n.start(t); n.stop(t + 0.06)
  }

  makeNoise() {
    const c = this.c
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return b
  }

  startCrackle() {
    const c = this.c
    const len = c.sampleRate * 3
    const b = c.createBuffer(1, len, c.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.012 // hiss
      if (Math.random() < 0.0006) d[i] += (Math.random() * 2 - 1) * 0.7 // pops
    }
    const src = c.createBufferSource(); src.buffer = b; src.loop = true
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200
    const g = c.createGain(); g.gain.value = 0.35
    this.crackleGain = g
    src.connect(hp).connect(g).connect(this.master)
    src.start()
  }
}

export const music = new Music()
if (import.meta.env.DEV) window.__music = music
