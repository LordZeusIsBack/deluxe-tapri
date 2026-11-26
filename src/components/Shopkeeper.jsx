import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../store'
import { SLOTS } from '../data'
import Person from './Person'
import { pose, applyPose, gait } from './anim'

// The bhaiya behind the counter: shuffles to whoever he's serving, hands over parcels, stirs the chai,
// gets defensive when someone throws a tantrum and does a namaste when you apologise.
export default function Shopkeeper() {
  const g = useRef()
  const rig = useRef({ seed: 3 })
  const parcel = useRef()
  const serveT = useRef(10)
  const pickT = useRef(10)
  const sceneT = useRef(10)
  const sorryT = useRef(10)
  const sceneX = useRef(0)
  const targetX = useRef(0)
  const phase = useRef(0)
  const bubble = useRef()
  const serveFx = useGame((s) => s.serveFx)
  const sceneFx = useGame((s) => s.sceneFx)
  const sorryFx = useGame((s) => s.sorryFx)
  const trayCount = useGame((s) => Object.values(s.tray).reduce((a, b) => a + b, 0))
  const prevTray = useRef(0)

  // react only to events that happen after mount (not stale counters)
  const seen = useRef({ serve: serveFx.n, scene: sceneFx.n, sorry: sorryFx.n })
  useEffect(() => { if (serveFx.n !== seen.current.serve) { seen.current.serve = serveFx.n; serveT.current = 0; targetX.current = SLOTS[serveFx.slot] } }, [serveFx])
  useEffect(() => { if (sceneFx.n !== seen.current.scene) { seen.current.scene = sceneFx.n; sceneT.current = 0; sceneX.current = SLOTS[sceneFx.slot] } }, [sceneFx])
  useEffect(() => { if (sorryFx.n !== seen.current.sorry) { seen.current.sorry = sorryFx.n; sorryT.current = 0; targetX.current = SLOTS[sorryFx.slot] } }, [sorryFx])
  useEffect(() => {
    if (trayCount > prevTray.current) pickT.current = 0
    prevTray.current = trayCount
  }, [trayCount])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = state.clock.elapsedTime
    const r = rig.current
    if (!g.current || !r.hips) return
    serveT.current += dt
    pickT.current += dt
    sceneT.current += dt
    sorryT.current += dt
    const s = useGame.getState()
    const brewing = !!s.brewing

    // where should I stand?
    let tx = targetX.current
    if (sceneT.current < 3.6) tx = THREE.MathUtils.clamp(sceneX.current * 0.4, -1, 1) // keeps a safe distance
    else if (brewing && serveT.current > 1.2 && sorryT.current > 1.5) tx = -1.45
    else if (serveT.current > 2.5 && sorryT.current > 2) {
      const waiting = s.customers.filter((c) => c.state === 'waiting')
      // go to the angriest customer
      waiting.sort((a, b) => a.patience / a.maxPatience - b.patience / b.maxPatience)
      tx = waiting.length ? SLOTS[waiting[0].slot] * 0.7 : Math.sin(t * 0.15) * 0.6
    }
    const prevX = g.current.position.x
    g.current.position.x = THREE.MathUtils.damp(prevX, tx, 3, dt)
    const vx = (g.current.position.x - prevX) / Math.max(dt, 1e-4)
    const speed = Math.abs(vx)

    // side-step shuffle (he walks sideways behind the counter)
    phase.current += speed * dt * 7
    let p
    if (speed > 0.12) {
      const gp = gait(phase.current, Math.min(1, speed / 1.2))
      p = pose({ ...gp, lThigh: gp.lThigh * 0.6, rThigh: gp.rThigh * 0.6, hipsRotZ: Math.sin(phase.current) * 0.05, torsoY: 0, headY: vx > 0 ? 0.4 : -0.4, lShX: 0.05, rShX: 0.05 })
    } else {
      const w = Math.sin(t * 0.5)
      p = pose({ hipsX: w * 0.02, hipsRotZ: w * 0.03, headY: Math.sin(t * 0.4) * 0.3, lKnee: Math.max(0, -w) * 0.12, rKnee: Math.max(0, w) * 0.12 })
    }

    if (brewing && sceneT.current > 3.6) {
      // stirring the patila with a ladle
      Object.assign(p, { rShX: -1.0, rOut: 0.35 + Math.sin(t * 7) * 0.2, rElbow: -0.9 + Math.cos(t * 7) * 0.2, headY: -0.55, headX: 0.3, torsoX: 0.12 })
    }
    if (pickT.current < 0.45) {
      const k = Math.sin((pickT.current / 0.45) * Math.PI)
      Object.assign(p, { lShX: -1.3 * k, lElbow: -0.3 - 0.4 * k, torsoX: 0.3 * k, headX: 0.3 * k })
    }
    if (serveT.current < 0.9) {
      // lean across the counter and hand it over
      const k = Math.sin((serveT.current / 0.9) * Math.PI)
      Object.assign(p, { rShX: -1.55 * k, rElbow: -0.2, lShX: -1.2 * k, lElbow: -0.6 * k, torsoX: 0.35 * k, headX: 0.1, mouth: 0.5 })
    } else if (serveT.current < 1.8) {
      // little head wobble: "aur kuch?"
      Object.assign(p, { headZ: Math.sin(serveT.current * 14) * 0.15, mouth: 0.4 })
    }
    if (sorryT.current < 1.8) {
      // namaste + bow
      const k = Math.min(1, sorryT.current * 4) * Math.min(1, (1.8 - sorryT.current) * 4)
      Object.assign(p, { lShX: -1.05 * k, rShX: -1.05 * k, lOut: -0.42 * k, rOut: -0.42 * k, lElbow: -1.75 * k, rElbow: -1.75 * k, torsoX: 0.35 * k, headX: 0.3 * k, mouth: 0.5 })
    }
    if (sceneT.current < 3.6) {
      const st = sceneT.current
      if (st < 1.8) {
        // flinch back, palms up defensively
        Object.assign(p, { lShX: -1.9, rShX: -1.9, lOut: 0.3, rOut: 0.3, lElbow: -1.2, rElbow: -1.2, torsoX: -0.2, headX: -0.15, hipsX: 0, mouth: 0.8, brow: -0.6, eyesY: 0.008 })
        if (st < 0.25) p.hipsY = 0.06 // startled hop
      } else {
        // wipes sweat off his forehead with the gamcha
        Object.assign(p, { rShX: -2.2 + Math.sin(st * 8) * 0.15, rOut: -0.2, rElbow: -1.9, headX: 0.2, mouth: 0.3, brow: -0.4 })
      }
    }

    applyPose(r, p, dt, t, 14)
    g.current.position.y = 0.12
    if (parcel.current) parcel.current.visible = serveT.current < 0.5
    if (bubble.current) bubble.current.style.opacity = sceneT.current < 3.2 && sceneT.current > 0.3 ? '1' : '0'
  })

  return (
    <group ref={g} position={[0, 0.12, 0.15]}>
      <Person
        rig={rig}
        skin="#a8693f" shirt="#d23b2f" pants="#ece6d6" hair="#151515" mustache vest belly={1.25}
        rightHand={(
          <mesh ref={parcel} position={[0, -0.06, 0.06]} visible={false}>
            <boxGeometry args={[0.12, 0.1, 0.1]} />
            <meshStandardMaterial color="#d9b77a" />
          </mesh>
        )}
      />
      <Html position={[0, 2.25, 0]} center zIndexRange={[41, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={bubble} className="keeper-say" style={{ opacity: 0 }}>Arey sahab, shaant ho jaiye! 😰</div>
      </Html>
    </group>
  )
}
