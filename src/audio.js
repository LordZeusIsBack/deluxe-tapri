// Tiny WebAudio synth — no audio files needed.
let ctx = null
let muted = false

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, dur = 0.12, type = 'sine', vol = 0.15, delay = 0, slideTo = null) {
  if (muted) return
  const c = ac()
  if (!c) return
  const t = c.currentTime + delay
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function noise(dur = 0.3, vol = 0.08, filterFreq = 1200) {
  if (muted) return
  const c = ac()
  if (!c) return
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = filterFreq
  const g = c.createGain()
  g.gain.value = vol
  src.connect(f).connect(g).connect(c.destination)
  src.start()
}

export const sfx = {
  click: () => tone(660, 0.06, 'square', 0.06),
  pick: () => { tone(520, 0.07, 'triangle', 0.12); tone(780, 0.08, 'triangle', 0.1, 0.05) },
  coin: () => { tone(988, 0.08, 'square', 0.08); tone(1319, 0.22, 'square', 0.08, 0.07) },
  register: () => { noise(0.12, 0.12, 3000); tone(1568, 0.3, 'triangle', 0.12, 0.08); tone(2093, 0.35, 'triangle', 0.1, 0.16) },
  angry: () => { tone(180, 0.25, 'sawtooth', 0.08, 0, 110); tone(150, 0.3, 'sawtooth', 0.08, 0.2, 90) },
  error: () => tone(200, 0.15, 'square', 0.07),
  bell: () => { tone(1760, 0.5, 'sine', 0.1); tone(2637, 0.4, 'sine', 0.05, 0.02) },
  brew: () => noise(0.8, 0.05, 600),
  ding: () => { tone(1046, 0.15, 'sine', 0.12); tone(1568, 0.3, 'sine', 0.1, 0.12) },
  honk: () => { tone(420, 0.18, 'square', 0.07); tone(420, 0.25, 'square', 0.07, 0.25) },
  thud: () => tone(120, 0.15, 'sine', 0.2, 0, 60),
  slam: () => { tone(95, 0.18, 'sine', 0.35, 0, 45); noise(0.08, 0.15, 400) },
  shout: () => {
    // a gruff "ARREY!" — formant-ish sawtooth sweep with rasp
    tone(260, 0.35, 'sawtooth', 0.09, 0, 180)
    tone(390, 0.3, 'sawtooth', 0.05, 0.02, 250)
    noise(0.3, 0.06, 900)
    tone(240, 0.4, 'sawtooth', 0.08, 0.42, 150)
  },
  grumble: () => { tone(140, 0.25, 'sawtooth', 0.04, 0, 110); tone(120, 0.3, 'sawtooth', 0.035, 0.22, 95) },
  crash: () => {
    noise(0.35, 0.25, 4500)
    ;[2637, 3136, 3520, 2794].forEach((f, i) => tone(f, 0.18, 'triangle', 0.05, 0.05 + i * 0.06))
  },
  gasp: () => { noise(0.4, 0.07, 1800); tone(520, 0.3, 'sine', 0.04, 0.05, 700) },
  sorry: () => { tone(660, 0.12, 'sine', 0.08); tone(550, 0.2, 'sine', 0.08, 0.12) },
  buy: () => { tone(784, 0.1, 'triangle', 0.1); tone(988, 0.1, 'triangle', 0.1, 0.08); tone(1175, 0.2, 'triangle', 0.1, 0.16) },
}

export const getAudioCtx = () => ac()

export function setMuted(m) { muted = m }
export function isMuted() { return muted }
export function unlockAudio() { ac() }
