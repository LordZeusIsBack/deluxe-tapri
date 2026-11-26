import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../store'
import { CUSTOMER_TYPES, ITEMS, SLOTS, ANNOYED_LINES, ANGRY_LINES } from '../data'
import { sfx } from '../audio'
import { bump } from '../fx'
import Person from './Person'
import { pose, applyPose, gait, dampAngle } from './anim'

const STREET_Z = 2.45
const COUNTER_Z = 1.72
const WALK = 2.0
const STOMP = 3.1
const clamp = THREE.MathUtils.clamp

export default function Customers() {
  const customers = useGame((s) => s.customers)
  return customers.map((c) => <Customer key={c.id} c={c} />)
}

// What a happy customer walks away holding
function propFor(order) {
  const items = order.map((o) => o.item)
  if (items.includes('cigarette')) return 'cigarette'
  if (items.includes('chai')) return 'chai'
  if (items.includes('colddrink')) return 'colddrink'
  return 'bag'
}

function HeldProp({ kind }) {
  if (kind === 'cigarette') {
    return (
      <group position={[0.02, -0.03, 0.05]} rotation={[Math.PI / 2, 0, 0.3]}>
        <mesh>
          <cylinderGeometry args={[0.008, 0.008, 0.09, 6]} />
          <meshStandardMaterial color="#f5f5f0" />
        </mesh>
        <mesh position={[0, 0.047, 0]}>
          <sphereGeometry args={[0.01, 6, 6]} />
          <meshStandardMaterial color="#ff5a00" emissive="#ff3300" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      </group>
    )
  }
  if (kind === 'chai') {
    return (
      <group position={[0, -0.04, 0.05]}>
        <mesh>
          <cylinderGeometry args={[0.035, 0.028, 0.09, 12]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.45} />
        </mesh>
        <mesh position={[0, -0.005, 0]}>
          <cylinderGeometry args={[0.031, 0.026, 0.065, 12]} />
          <meshStandardMaterial color="#b9773a" />
        </mesh>
      </group>
    )
  }
  if (kind === 'colddrink') {
    return (
      <group position={[0, -0.03, 0.04]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.032, 0.15, 12]} />
          <meshStandardMaterial color="#3b1a0a" />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.01, 0.028, 0.05, 10]} />
          <meshStandardMaterial color="#3b1a0a" />
        </mesh>
      </group>
    )
  }
  return (
    <mesh position={[0, -0.1, 0.02]} castShadow>
      <boxGeometry args={[0.16, 0.18, 0.08]} />
      <meshStandardMaterial color="#c9a26b" roughness={1} />
    </mesh>
  )
}

// The creator's gear: phone, vlog camera on a selfie stick, or a handheld action cam
function FilmProp({ kind }) {
  const led = useRef()
  useFrame(({ clock }) => { if (led.current) led.current.visible = Math.sin(clock.elapsedTime * 6) > 0 })
  if (kind === 'camera') {
    return (
      <group>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.4, 6]} />
          <meshStandardMaterial color="#333" metalness={0.8} />
        </mesh>
        <group position={[0, -0.42, 0]}>
          <mesh>
            <boxGeometry args={[0.1, 0.07, 0.06]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
          <mesh position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.025, 0.03, 12]} />
            <meshStandardMaterial color="#444" metalness={0.6} />
          </mesh>
          <mesh ref={led} position={[0.035, 0.04, 0]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={3} toneMapped={false} />
          </mesh>
        </group>
      </group>
    )
  }
  if (kind === 'gopro') {
    return (
      <group position={[0, -0.05, 0.03]}>
        <mesh>
          <boxGeometry args={[0.06, 0.045, 0.04]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh ref={led} position={[0.02, 0.026, 0]}>
          <sphereGeometry args={[0.007, 6, 6]} />
          <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      </group>
    )
  }
  return (
    <group position={[0, -0.05, 0.03]} rotation={[0.2, 0, 0]}>
      <mesh>
        <boxGeometry args={[0.07, 0.13, 0.012]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0, -0.007]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.06, 0.115]} />
        <meshStandardMaterial color="#8fd3ff" emissive="#5ab8ff" emissiveIntensity={1.2} />
      </mesh>
      <mesh ref={led} position={[0.022, 0.05, 0.008]}>
        <sphereGeometry args={[0.006, 6, 6]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={3} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Customer({ c }) {
  const type = useMemo(() => CUSTOMER_TYPES.find((t) => t.id === c.type), [c.type])
  const prop = useMemo(() => propFor(c.order), [c.order])
  const group = useRef()
  const rig = useRef({ seed: c.seed * 10 })
  const propRef = useRef()
  const steam = useRef([])
  const smoke = useRef([])
  const handPos = useRef(new THREE.Vector3())
  const pos = useRef(c.atCounter ? new THREE.Vector3(SLOTS[c.slot], 0, COUNTER_Z) : new THREE.Vector3(c.fromLeft ? -15 : 15, 0, STREET_Z)) // atCounter: dev/testing only
  const yaw = useRef(c.atCounter ? Math.PI : c.fromLeft ? Math.PI / 2 : -Math.PI / 2)
  const vel = useRef(0)
  const path = useRef([])
  const lastState = useRef(null)
  const stateT = useRef(0)
  const phase = useRef(c.seed * 10)
  const glance = useRef({ t: 0, y: 0 })
  const slam = useRef({ next: 0.8 + c.seed, t: 9, hit: false })
  const sceneHits = useRef(0)
  const react = useRef({ t: 99, dx: 0 })
  const arrive = useGame((s) => s.arrive)
  const remove = useGame((s) => s.removeCustomer)
  const serve = useGame((s) => s.serve)
  const sceneFx = useGame((s) => s.sceneFx)
  const slotX = SLOTS[c.slot]

  // other customers flinch and stare when someone loses it
  const seenScene = useRef(sceneFx.n)
  useEffect(() => {
    if (sceneFx.n === seenScene.current) return
    seenScene.current = sceneFx.n
    if (sceneFx.id !== c.id) react.current = { t: 0, dx: SLOTS[sceneFx.slot] - slotX }
  }, [sceneFx.n]) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((state, rawDt) => {
    const g = group.current
    const r = rig.current
    if (!g || !r.hips) return
    const dt = Math.min(rawDt, 0.05)
    const t = state.clock.elapsedTime

    // (re)plan the route whenever the state changes
    if (lastState.current !== c.state) {
      lastState.current = c.state
      stateT.current = 0
      sceneHits.current = 0
      if (c.state === 'walking') path.current = [new THREE.Vector3(slotX, 0, STREET_Z), new THREE.Vector3(slotX, 0, COUNTER_Z)]
      if (c.state === 'leaving') {
        const exit = c.seed < 0.5 ? -17 : 17
        path.current = [new THREE.Vector3(slotX, 0, STREET_Z + 0.2), new THREE.Vector3(exit, 0, STREET_Z + 0.2)]
      }
      if (c.state === 'waiting' || c.state === 'scene') path.current = []
    }
    stateT.current += dt
    react.current.t += dt
    const st = stateT.current
    const happy = c.state === 'leaving' && c.mood === 'happy'
    const angryLeave = c.state === 'leaving' && c.mood === 'angry'
    const holding = happy && st < 1.5

    // ---------- locomotion: accelerate, decelerate, turn before walking ----------
    let moving = false
    let wantYaw = yaw.current
    if (path.current.length && !holding) {
      const target = path.current[0]
      const dx = target.x - pos.current.x
      const dz = target.z - pos.current.z
      const dist = Math.hypot(dx, dz)
      if (dist < 0.04) {
        pos.current.set(target.x, 0, target.z)
        path.current.shift()
        if (!path.current.length) {
          if (c.state === 'walking') arrive(c.id)
          if (c.state === 'leaving') remove(c.id)
        }
      } else {
        wantYaw = Math.atan2(dx, dz)
        let diff = Math.abs(((wantYaw - yaw.current + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
        const max = angryLeave ? STOMP : WALK
        const last = path.current.length === 1
        let targetV = last ? max * clamp(dist / 0.8, 0.3, 1) : max
        if (diff > 0.9) targetV = 0.25 // turn on the spot first
        vel.current = THREE.MathUtils.damp(vel.current, targetV, targetV > vel.current ? 3 : 8, dt)
        const step = Math.min(dist, vel.current * dt)
        pos.current.x += (dx / dist) * step
        pos.current.z += (dz / dist) * step
        moving = true
      }
    } else {
      vel.current = THREE.MathUtils.damp(vel.current, 0, 10, dt)
    }
    if (!moving && (c.state === 'waiting' || c.state === 'scene' || holding)) wantYaw = Math.PI
    yaw.current = dampAngle(yaw.current, wantYaw, moving ? 7 : 5, dt)
    g.rotation.y = yaw.current
    g.position.set(pos.current.x, 0, pos.current.z)

    // ---------- build the pose ----------
    const speedAmt = clamp(vel.current / 1.1, 0, 1)
    phase.current += (vel.current * dt * Math.PI * 2) / 1.3 + (moving && speedAmt < 0.3 ? dt * 6 : 0)
    let p
    if (moving || speedAmt > 0.05) {
      p = pose(gait(phase.current, Math.max(speedAmt, moving ? 0.35 : 0), angryLeave ? 1 : 0))
    } else {
      // idle: weight shift + breathing + glancing around
      const w = Math.sin(t * 0.6 + c.seed * 9)
      p = pose({ hipsX: w * 0.03, hipsRotZ: w * 0.035, torsoZ: -w * 0.02, lKnee: Math.max(0, -w) * 0.18, rKnee: Math.max(0, w) * 0.18, lThigh: -Math.max(0, -w) * 0.08, rThigh: -Math.max(0, w) * 0.08 })
      glance.current.t -= dt
      if (glance.current.t <= 0) { glance.current.t = 1.5 + Math.random() * 3; glance.current.y = (Math.random() - 0.5) * 1.1 }
      p.headY = glance.current.y
    }

    const ratio = c.state === 'waiting' ? c.patience / c.maxPatience : 1
    const anger = c.state === 'scene' || angryLeave ? 1 : clamp((0.62 - ratio) / 0.55, 0, 1)

    if (c.state === 'waiting') {
      if (ratio > 0.6) {
        if (type.dance) {
          // shooting a reel: little dance to the beat
          const b = t * Math.PI * 2 * 1.8
          Object.assign(p, {
            hipsX: Math.sin(b / 2) * 0.06, hipsRotZ: Math.sin(b / 2) * 0.1, hipsY: -Math.abs(Math.sin(b)) * 0.04,
            lKnee: Math.max(0, Math.sin(b / 2)) * 0.3, rKnee: Math.max(0, -Math.sin(b / 2)) * 0.3,
            lShX: -2.3 + Math.sin(b) * 0.4, lOut: 0.5 + Math.sin(b / 2) * 0.25, lElbow: -0.7,
            torsoY: Math.sin(b / 2) * 0.22, headZ: Math.sin(b / 2) * 0.15, mouth: 0.5,
          })
        }
        // calm: maybe scrolling the phone
        if (!type.films && c.seed < 0.5 && Math.sin(t * 0.35 + c.seed * 20) > 0.2) {
          Object.assign(p, { lShX: -0.9, lElbow: -1.3, lOut: -0.15, headX: 0.4, headY: 0.15, eyesY: -0.01 })
        }
      } else if (ratio > 0.35) {
        // annoyed: arms crossed, tapping foot, sighing, checking watch
        const watch = Math.sin(t * 0.8 + c.seed * 7) > 0.75
        Object.assign(p, {
          lShX: -0.55, rShX: -0.55, lOut: -0.4, rOut: -0.4, lElbow: -1.95, rElbow: -1.95,
          rThigh: -0.08 - Math.max(0, Math.sin(t * 9)) * 0.12, rKnee: 0.12 + Math.max(0, Math.sin(t * 9)) * 0.2,
          headZ: 0.12, brow: 0.45, red: 0.15, torsoX: Math.sin(t * 0.9) > 0.9 ? -0.12 : 0,
        })
        if (watch) Object.assign(p, { lShX: -1.15, lElbow: -1.5, lOut: -0.1, headX: 0.35, headY: 0.25, headZ: 0 })
      } else {
        // angry → furious: hands on hips, then banging the counter
        const furious = ratio < 0.15
        Object.assign(p, {
          lOut: 0.6, rOut: 0.6, lShX: 0.25, rShX: 0.25, lElbow: -1.6, rElbow: -1.6,
          torsoX: 0.14, headX: 0.12, brow: 1, red: furious ? 0.9 : 0.55,
          mouth: Math.sin(t * (furious ? 11 : 7)) > 0.1 ? 1 : 0.2,
          headY: Math.sin(t * 5) * 0.15,
        })
        const sl = slam.current
        sl.next -= dt
        if (sl.next <= 0) { sl.t = 0; sl.hit = false; sl.next = furious ? 0.55 + Math.random() * 0.2 : 1.4 + Math.random() * 0.8 }
        sl.t += dt
        if (sl.t < 0.45) {
          const raise = sl.t < 0.2
          const both = furious
          const up = { ShX: -2.3, Elbow: -0.5, Out: 0.15 }
          const down = { ShX: -0.95, Elbow: -0.25, Out: 0.1 }
          const a = raise ? up : down
          Object.assign(p, { rShX: a.ShX, rElbow: a.Elbow, rOut: a.Out, torsoX: raise ? -0.05 : 0.3 })
          if (both) Object.assign(p, { lShX: a.ShX, lElbow: a.Elbow, lOut: a.Out })
          if (!raise && !sl.hit && sl.t > 0.27) {
            sl.hit = true
            bump(furious ? 0.07 : 0.04, furious ? 1 : 0.6)
            sfx.slam()
          }
        }
        if (furious) p.hipsY = Math.abs(Math.sin(t * 8)) * 0.05
      }
      // flinch + stare when another customer kicks off
      if (react.current.t < 2.5) {
        const k = react.current.t < 0.3 ? 1 : 0.8
        Object.assign(p, { headY: react.current.dx > 0 ? -0.95 * k : 0.95 * k, torsoX: -0.12, torsoY: react.current.dx > 0 ? -0.3 : 0.3, eyesY: 0.006 })
      }
    }

    if (c.state === 'scene') {
      const s = st
      Object.assign(p, { brow: 1, red: 1, mouth: Math.sin(t * 13) > -0.3 ? 1 : 0.4, torsoX: 0.15 })
      if (s < 1.05) {
        // double-fist slam on the counter
        const beat = (s % 0.42) / 0.42
        const raise = beat < 0.55
        const a = raise ? -2.5 : -0.95
        Object.assign(p, { lShX: a, rShX: a, lElbow: raise ? -0.6 : -0.2, rElbow: raise ? -0.6 : -0.2, lOut: 0.15, rOut: 0.15, torsoX: raise ? -0.1 : 0.35, hipsY: raise ? 0 : -0.06, lKnee: raise ? 0 : 0.25, rKnee: raise ? 0 : 0.25 })
        const hits = Math.floor((s + 0.42 * 0.45) / 0.42)
        if (hits > sceneHits.current && !raise) {
          sceneHits.current = hits
          bump(0.14, 1.5)
          sfx.slam()
        }
      } else if (s < 1.7) {
        // sweeping the counter clean
        const k = (s - 1.05) / 0.65
        Object.assign(p, { rShX: -1.15, rElbow: -0.15, rOut: THREE.MathUtils.lerp(1.0, -0.5, k), torsoY: THREE.MathUtils.lerp(-0.5, 0.45, k), lShX: 0.3, lOut: 0.5, lElbow: -1.2 })
      } else {
        // full tantrum: arms flailing, jumping, head shaking, pointing
        const f = t * 12
        Object.assign(p, {
          lShX: -2.5 + Math.sin(f) * 0.45, rShX: -2.5 + Math.sin(f + 2) * 0.45,
          lOut: 0.45 + Math.sin(f * 0.7) * 0.3, rOut: 0.45 + Math.cos(f * 0.7) * 0.3,
          lElbow: -0.5 + Math.sin(f) * 0.3, rElbow: -0.5 + Math.cos(f) * 0.3,
          hipsY: Math.abs(Math.sin(t * 9)) * 0.14,
          lKnee: Math.abs(Math.sin(t * 9)) * 0.35, rKnee: Math.abs(Math.sin(t * 9)) * 0.35,
          headY: Math.sin(t * 15) * 0.35, headX: -0.15, torsoX: -0.05,
        })
        if (s > 2.8) Object.assign(p, { rShX: -1.6, rElbow: 0, rOut: 0.05, lShX: 0.3, lOut: 0.6, lElbow: -1.6, hipsY: 0, lKnee: 0, rKnee: 0, headY: 0 }) // pointing at the shopkeeper
      }
    }

    if (happy && type.films) {
      if (holding && st < 0.5) Object.assign(p, { lShX: -1.35, lElbow: -0.3, lOut: 0.05, torsoX: 0.18, headX: 0.15 })
      else if (holding) Object.assign(p, { headX: Math.sin((st - 0.5) * 9) * 0.22, lShX: -1.0, lElbow: -1.4, mouth: 0.7 })
      else Object.assign(p, { lShX: -0.3, lElbow: -1.3 })
    } else if (happy) {
      if (holding) {
        if (st < 0.5) {
          // reach out and take the goods
          Object.assign(p, { rShX: -1.35, rElbow: -0.3, rOut: 0.05, torsoX: 0.18, headX: 0.15 })
        } else {
          // nod + thank-you wave / namaste
          Object.assign(p, { headX: Math.sin((st - 0.5) * 9) * 0.22, rShX: -0.7, rElbow: -1.3, lShX: -2.6, lElbow: -0.4, lOut: 0.35 + Math.sin(st * 14) * 0.25, mouth: 0.6, hipsY: Math.abs(Math.sin(st * 7)) * 0.06 })
        }
      } else if (prop === 'chai' || prop === 'cigarette' || prop === 'colddrink') {
        // sip / puff every few seconds while strolling off
        const cyc = (st + c.seed * 3) % 3.2
        if (cyc < 1.1) Object.assign(p, { rShX: -0.55, rOut: -0.3, rElbow: -2.35, headX: prop === 'chai' ? -0.15 : 0 })
        else Object.assign(p, { rShX: -0.35, rElbow: -1.2 })
      } else {
        Object.assign(p, { rShX: 0.05, rElbow: -0.2 })
      }
    }
    // creators keep the camera rolling (except when they're too angry to care)
    if (type.films && (c.state === 'walking' || happy || (c.state === 'waiting' && ratio > 0.35))) {
      const fp = type.films === 'camera' ? { rShX: -1.75, rOut: 0.3, rElbow: -0.15 }
        : type.films === 'gopro' ? { rShX: -1.25, rOut: 0.1, rElbow: -0.95 }
          : { rShX: -1.45, rOut: 0.45, rElbow: -0.75 }
      Object.assign(p, fp)
      if (!moving && !holding) Object.assign(p, { headY: type.films === 'camera' ? 0.1 : 0.3, mouth: Math.sin(t * 9 + c.seed) > 0 ? 0.7 : 0.15 })
    }
    if (angryLeave) {
      Object.assign(p, { brow: 1, red: clamp(1 - (st - 0.5) / 4, 0.2, 1), mouth: Math.sin(t * 6) > 0.3 ? 0.6 : 0.1 })
      if (st < 1.0) p.headY = 1.1 // glare back over the shoulder
    }

    applyPose(r, p, dt, t, c.state === 'scene' ? 22 : 13)

    // held item appears after the hand-over
    if (propRef.current) propRef.current.visible = happy && st > 0.42

    // anger steam puffs from the head
    steam.current.forEach((m, i) => {
      if (!m) return
      const on = anger > 0.55
      const life = (t * 1.4 + i * 0.25) % 1
      m.visible = on
      m.position.set((i % 2 ? 0.13 : -0.13) * (1 + life * 0.5), 1.82 + life * 0.45, 0)
      m.scale.setScalar(0.035 + life * 0.07)
      m.material.opacity = (1 - life) * 0.7
    })

    // cigarette smoke trail (world space)
    const smokeHand = type.films ? r.lHand : r.rHand
    if (prop === 'cigarette' && happy && st > 0.6 && smokeHand) {
      smokeHand.getWorldPosition(handPos.current)
      smoke.current.forEach((m, i) => {
        if (!m) return
        const life = (t * 0.7 + i / smoke.current.length) % 1
        if (life < 0.04) m.userData.origin = handPos.current.clone()
        const o = m.userData.origin || handPos.current
        m.visible = true
        m.position.set(o.x + Math.sin(t * 2 + i) * 0.08 * life, o.y + 0.08 + life * 0.7, o.z + life * 0.1)
        m.scale.setScalar(0.03 + life * 0.1)
        m.material.opacity = (1 - life) * 0.35
      })
    } else {
      smoke.current.forEach((m) => m && (m.visible = false))
    }
  })

  const clickable = c.state === 'waiting'
  return (
    <>
      <group
        ref={group}
        position={[pos.current.x, 0, pos.current.z]}
        rotation={[0, yaw.current, 0]}
        onClick={(e) => { if (clickable) { e.stopPropagation(); serve(c.id) } }}
        onPointerOver={() => { if (clickable) document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >
        <Person
          rig={rig}
          skin={type.skin} shirt={type.shirt} pants={type.pants} hair={type.hair} hat={type.hat} hatColor={type.hatColor}
          mustache={type.id === 'uncle' || type.id === 'auto'} belly={type.id === 'uncle' ? 1.3 : 1}
          extras={type.extras || []}
          rightHand={type.films ? <FilmProp kind={type.films} /> : <group ref={propRef} visible={false}><HeldProp kind={prop} /></group>}
          leftHand={type.films ? <group ref={propRef} visible={false}><HeldProp kind={prop} /></group> : null}
        />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} ref={(el) => (steam.current[i] = el)} visible={false}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.6} depthWrite={false} />
          </mesh>
        ))}
        {c.state === 'waiting' && <Bubble c={c} />}
        {c.state === 'scene' && (
          <Html position={[0, 2.45, 0]} center zIndexRange={[42, 0]} style={{ pointerEvents: 'none' }}>
            <div className="shout">{c.sceneLine}</div>
          </Html>
        )}
        {c.state === 'leaving' && (
          <Html position={[0, 2.25, 0]} center zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`mood ${c.mood}`}>{c.mood === 'happy' ? (c.calmed ? '🙂' : '😄') : '🤬'}</div>
          </Html>
        )}
      </group>
      {prop === 'cigarette' && [0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} ref={(el) => (smoke.current[i] = el)} visible={false}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#d8d8d8" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}

function Bubble({ c }) {
  const type = CUSTOMER_TYPES.find((t) => t.id === c.type)
  const tray = useGame((s) => s.tray)
  const serve = useGame((s) => s.serve)
  const apologize = useGame((s) => s.apologize)
  const ratio = c.patience / c.maxPatience
  const ready = c.order.every((o) => (tray[o.item] || 0) >= o.qty)
  const total = c.order.reduce((a, o) => a + ITEMS[o.item].price * o.qty, 0)
  const barColor = ratio > 0.6 ? '#3ddc84' : ratio > 0.35 ? '#ffc53d' : '#ff4d4f'
  const stage = ratio > 0.6 ? 'calm' : ratio > 0.35 ? 'annoyed' : ratio > 0.15 ? 'angry' : 'furious'
  const pickLine = (arr) => arr[Math.floor(c.seed * 1000) % arr.length]
  const line = c.calmed && stage !== 'furious' ? 'Theek hai… par jaldi!' : stage === 'calm' ? c.line : stage === 'annoyed' ? pickLine(ANNOYED_LINES) : pickLine(ANGRY_LINES)
  const canSorry = !c.calmed && ratio <= 0.45
  return (
    <Html position={[0, 2.4, 0]} center zIndexRange={[40, 0]}>
      <div className={`bubble ${stage}`}>
        {type?.badge && <div className="rec"><span className="rec-dot" />REC · {type.badge}</div>}
        <div className="bubble-line">{stage === 'furious' ? '🤬 ' : stage === 'angry' ? '😠 ' : stage === 'annoyed' ? '😒 ' : ''}“{line}”</div>
        <div className="bubble-order">
          {c.order.map((o) => {
            const have = (tray[o.item] || 0) >= o.qty
            return (
              <span key={o.item} className={`chip ${have ? 'have' : ''}`} title={ITEMS[o.item].name}>
                <span className="chip-emoji">{ITEMS[o.item].emoji}</span>
                {o.qty > 1 && <b>×{o.qty}</b>}
                {have && <i>✓</i>}
              </span>
            )
          })}
        </div>
        <div className="patience"><div style={{ width: `${ratio * 100}%`, background: barColor }} /></div>
        <div className="bubble-actions">
          <button className={`serve ${ready ? 'ready' : ''}`} onClick={(e) => { e.stopPropagation(); serve(c.id) }}>
            {ready ? `Serve ₹${total}` : `₹${total}`}
          </button>
          {canSorry && (
            <button className="sorry" title="Calm them down (+time, but no tip)" onClick={(e) => { e.stopPropagation(); apologize(c.id) }}>🙏 Sorry</button>
          )}
        </div>
      </div>
    </Html>
  )
}
