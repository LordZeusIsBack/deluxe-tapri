import * as THREE from 'three'

const damp = THREE.MathUtils.damp
const ANGRY_RED = new THREE.Color('#d8382a')
const tmpColor = new THREE.Color()

// A pose is a flat set of joint targets. Arms use "out" for sideways lift (mirrored per side),
// so the same number means the same thing for left and right.
export const NEUTRAL = {
  hipsY: 0, hipsX: 0, hipsRotZ: 0, hipsRotY: 0,
  torsoX: 0, torsoY: 0, torsoZ: 0,
  headX: 0, headY: 0, headZ: 0,
  lThigh: 0, rThigh: 0, lKnee: 0, rKnee: 0,
  lShX: 0.05, lOut: 0.08, rShX: 0.05, rOut: 0.08,
  lElbow: -0.15, rElbow: -0.15,
  mouth: 0, brow: 0, red: 0, eyesY: 0,
}

export const pose = (o) => Object.assign({}, NEUTRAL, o)

// Smoothly drives a rig toward a pose. `k` = stiffness (higher = snappier).
export function applyPose(rig, p, dt, t, k = 12) {
  const r = rig
  if (!r.hips) return
  r.hips.position.y = damp(r.hips.position.y, 0.93 + p.hipsY, k * 1.5, dt)
  r.hips.position.x = damp(r.hips.position.x, p.hipsX, k, dt)
  r.hips.rotation.z = damp(r.hips.rotation.z, p.hipsRotZ, k, dt)
  r.hips.rotation.y = damp(r.hips.rotation.y, p.hipsRotY, k, dt)
  r.torso.rotation.x = damp(r.torso.rotation.x, p.torsoX, k, dt)
  r.torso.rotation.y = damp(r.torso.rotation.y, p.torsoY, k, dt)
  r.torso.rotation.z = damp(r.torso.rotation.z, p.torsoZ, k, dt)
  r.head.rotation.x = damp(r.head.rotation.x, p.headX, k * 0.8, dt)
  r.head.rotation.y = damp(r.head.rotation.y, p.headY, k * 0.8, dt)
  r.head.rotation.z = damp(r.head.rotation.z, p.headZ, k * 0.8, dt)
  r.lThigh.rotation.x = damp(r.lThigh.rotation.x, p.lThigh, k * 1.5, dt)
  r.rThigh.rotation.x = damp(r.rThigh.rotation.x, p.rThigh, k * 1.5, dt)
  r.lKnee.rotation.x = damp(r.lKnee.rotation.x, p.lKnee, k * 1.5, dt)
  r.rKnee.rotation.x = damp(r.rKnee.rotation.x, p.rKnee, k * 1.5, dt)
  r.lShoulder.rotation.x = damp(r.lShoulder.rotation.x, p.lShX, k, dt)
  r.rShoulder.rotation.x = damp(r.rShoulder.rotation.x, p.rShX, k, dt)
  r.lShoulder.rotation.z = damp(r.lShoulder.rotation.z, -p.lOut, k, dt)
  r.rShoulder.rotation.z = damp(r.rShoulder.rotation.z, p.rOut, k, dt)
  r.lElbow.rotation.x = damp(r.lElbow.rotation.x, p.lElbow, k, dt)
  r.rElbow.rotation.x = damp(r.rElbow.rotation.x, p.rElbow, k, dt)

  // breathing
  if (r.chest) r.chest.scale.y = 1 + Math.sin(t * 2.2 + (r.seed || 0)) * 0.012

  // face
  if (r.mouth) r.mouth.scale.y = damp(r.mouth.scale.y, 0.25 + p.mouth * 0.9, 20, dt)
  if (r.lBrow) {
    r.lBrow.rotation.z = damp(r.lBrow.rotation.z, -0.45 * p.brow, 10, dt)
    r.rBrow.rotation.z = damp(r.rBrow.rotation.z, 0.45 * p.brow, 10, dt)
    r.lBrow.position.y = r.rBrow.position.y = damp(r.lBrow.position.y, 0.05 - 0.012 * p.brow, 10, dt)
  }
  // blink every few seconds
  r.blinkT = (r.blinkT ?? Math.random() * 3) - dt
  let eyeScale = 1
  if (r.blinkT < 0.12) eyeScale = 0.1
  if (r.blinkT < 0) r.blinkT = 2 + Math.random() * 3
  if (r.lEye) {
    r.lEye.scale.y = r.rEye.scale.y = eyeScale
    r.lEye.position.y = r.rEye.position.y = p.eyesY
  }
  // flush red with anger
  if (r.skinMat && r.baseSkin) {
    r.redNow = damp(r.redNow || 0, p.red, 3, dt)
    tmpColor.copy(r.baseSkin).lerp(ANGRY_RED, r.redNow * 0.55)
    r.skinMat.color.copy(tmpColor)
  }
}

// Walk cycle. `phase` in radians, `amt` 0..1 (blend in with speed), `stomp` for angry walking.
export function gait(phase, amt, stomp = 0) {
  const s = Math.sin(phase)
  const c = Math.cos(phase)
  const swing = 0.5 + stomp * 0.15
  const arm = (0.38 + stomp * 0.35) * amt
  return {
    hipsY: (Math.cos(phase * 2) * 0.03 - 0.015) * amt,
    hipsRotZ: s * 0.045 * amt,
    hipsRotY: -s * 0.08 * amt,
    torsoY: s * 0.14 * amt,
    torsoX: (0.06 + stomp * 0.12) * amt,
    headY: -s * 0.06 * amt,
    headX: -0.04 * amt,
    lThigh: -s * swing * amt,
    rThigh: s * swing * amt,
    lKnee: (Math.max(0, c) * 0.95 + 0.06) * amt,
    rKnee: (Math.max(0, -c) * 0.95 + 0.06) * amt,
    lShX: s * arm,
    rShX: -s * arm,
    lElbow: -0.25 - Math.max(0, -s) * 0.4 * amt - stomp * 0.5,
    rElbow: -0.25 - Math.max(0, s) * 0.4 * amt - stomp * 0.5,
    lOut: 0.1,
    rOut: 0.1,
  }
}

export function dampAngle(a, b, lambda, dt) {
  let diff = (b - a) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * (1 - Math.exp(-lambda * dt))
}
