import * as THREE from 'three'
import { DAY_LENGTH } from '../data'

// 0 → 7:00 AM, 1 → 10:00 PM
export const dayProgress = (time) => Math.min(1, Math.max(0, time / DAY_LENGTH))

export function clockLabel(time) {
  const mins = 7 * 60 + dayProgress(time) * 15 * 60
  let h = Math.floor(mins / 60)
  const m = Math.floor(mins % 60)
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`
}

// 0 during day, ramps to 1 after sunset (~6:30 PM)
export function nightFactor(time) {
  const p = dayProgress(time)
  return THREE.MathUtils.smoothstep(p, 0.7, 0.88)
}

const KEYS = [
  [0.0, new THREE.Color('#f7c59f')], // dawn
  [0.12, new THREE.Color('#9fd3f7')],
  [0.55, new THREE.Color('#7ec3f0')],
  [0.72, new THREE.Color('#f59e5b')], // sunset
  [0.82, new THREE.Color('#6b3d78')],
  [1.0, new THREE.Color('#141a33')], // night
]
const tmp = new THREE.Color()
export function skyColor(time, out = tmp) {
  const p = dayProgress(time)
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [a, ca] = KEYS[i]
    const [b, cb] = KEYS[i + 1]
    if (p <= b) return out.copy(ca).lerp(cb, (p - a) / (b - a))
  }
  return out.copy(KEYS[KEYS.length - 1][1])
}
