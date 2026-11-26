import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../store'
import { SLOTS } from '../data'
import { sfx } from '../audio'
import { fx, bump } from '../fx'

// Rising "+₹45" text
export function Floaters() {
  const floaters = useGame((s) => s.floaters)
  return floaters.map((f) => (
    <Html key={f.id} position={f.pos} center zIndexRange={[45, 0]} style={{ pointerEvents: 'none' }}>
      <div className="floater" style={{ color: f.color }}>{f.text}</div>
    </Html>
  ))
}

// Gold coins arc from the customer into the galla (cash box) whenever an order is served
const GALLA = new THREE.Vector3(1.55, 1.25, 0.72)
export function CoinBurst() {
  const serveFx = useGame((s) => s.serveFx)
  const [bursts, setBursts] = useState([])
  const seenServe = useRef(serveFx.n)
  useEffect(() => {
    if (serveFx.n === seenServe.current) return
    seenServe.current = serveFx.n
    const id = serveFx.n
    setBursts((b) => [...b, { id, x: SLOTS[serveFx.slot] }])
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1500)
  }, [serveFx])
  return (
    <>
      {bursts.map((b) => <Burst key={b.id} x={b.x} />)}
      <Galla />
    </>
  )
}

function Burst({ x }) {
  const coins = useRef([])
  const t = useRef(0)
  const data = useRef(Array.from({ length: 7 }, (_, i) => ({ delay: i * 0.07, spin: 5 + Math.random() * 10, h: 0.8 + Math.random() * 0.6, off: (Math.random() - 0.5) * 0.4 })))
  useFrame((_, dt) => {
    t.current += dt
    coins.current.forEach((c, i) => {
      if (!c) return
      const d = data.current[i]
      const k = THREE.MathUtils.clamp((t.current - d.delay) / 0.7, 0, 1)
      c.visible = k > 0 && k < 1
      const start = new THREE.Vector3(x + d.off, 1.7, 1.6)
      c.position.lerpVectors(start, GALLA, k)
      c.position.y += Math.sin(k * Math.PI) * d.h
      c.rotation.x += dt * d.spin
      c.rotation.z += dt * d.spin * 0.5
    })
  })
  return data.current.map((_, i) => (
    <mesh key={i} ref={(el) => (coins.current[i] = el)} visible={false}>
      <cylinderGeometry args={[0.05, 0.05, 0.012, 16]} />
      <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.2} emissive="#aa7700" emissiveIntensity={0.4} />
    </mesh>
  ))
}

// The cash box behind the counter; it jiggles when money lands in it.
function Galla() {
  const ref = useRef()
  const serveFx = useGame((s) => s.serveFx)
  const kick = useRef(10)
  useEffect(() => { if (serveFx.n) kick.current = -0.6 }, [serveFx])
  useFrame((_, dt) => {
    kick.current += dt
    if (!ref.current) return
    const k = kick.current > 0 && kick.current < 0.4 ? Math.sin(kick.current * 40) * (0.4 - kick.current) : 0
    ref.current.rotation.z = k * 0.4
    ref.current.scale.y = 1 + Math.abs(k) * 0.4
  })
  return (
    <group ref={ref} position={[GALLA.x, 1.16, GALLA.z]}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[0.32, 0.16, 0.24]} />
        <meshStandardMaterial color="#2a5ba8" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.165, 0]}>
        <boxGeometry args={[0.12, 0.01, 0.02]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  )
}

// ---------- Tantrum aftermath: something gets swept off the counter and smashes on the footpath ----------
export function KnockOver() {
  const sceneFx = useGame((s) => s.sceneFx)
  const [drops, setDrops] = useState([])
  const seenScene = useRef(sceneFx.n)
  useEffect(() => {
    if (sceneFx.n === seenScene.current) return
    seenScene.current = sceneFx.n
    if (!sceneFx.broken) return
    const id = sceneFx.n
    const item = sceneFx.broken
    const x = SLOTS[sceneFx.slot]
    const start = setTimeout(() => setDrops((d) => [...d, { id, item, x }]), 1250)
    setTimeout(() => setDrops((d) => d.filter((v) => v.id !== id)), 9000)
    return () => clearTimeout(start)
  }, [sceneFx])
  return drops.map((d) => <Drop key={d.id} {...d} />)
}

const ITEM_COLORS = { chai: '#b9773a', cigarette: '#f5f5f0', paan: '#3a9b2e', samosa: '#d99a3e', biscuit: '#f2c14e', colddrink: '#3b1a0a', bunmaska: '#e2a24f' }

function Drop({ item, x }) {
  const obj = useRef()
  const shards = useRef([])
  const puddle = useRef()
  const st = useRef({
    p: new THREE.Vector3(x + 0.2, 1.25, 1.05),
    v: new THREE.Vector3((Math.random() - 0.3) * 1.2, 1.8, 2.3),
    landed: false,
    t: 0,
    shardV: Array.from({ length: 10 }, () => new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3)),
    shardP: [],
  })
  const glassy = item === 'chai' || item === 'colddrink'
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = st.current
    s.t += dt
    if (!s.landed) {
      s.v.y -= 9.8 * dt
      s.p.addScaledVector(s.v, dt)
      if (obj.current) {
        obj.current.position.copy(s.p)
        obj.current.rotation.x += dt * 9
        obj.current.rotation.z += dt * 6
      }
      if (s.p.y <= 0.05) {
        s.landed = true
        s.p.y = 0.05
        bump(0.05, 0)
        if (glassy) {
          sfx.crash()
          if (obj.current) obj.current.visible = false
          s.shardP = s.shardV.map(() => s.p.clone())
        } else {
          sfx.thud()
          s.v.set(s.v.x * 0.3, 1.2, s.v.z * 0.3) // little bounce, then lies there
          s.landed = 'bounce'
        }
      }
    } else if (s.landed === 'bounce') {
      s.v.y -= 9.8 * dt
      s.p.addScaledVector(s.v, dt)
      if (s.p.y <= 0.04) { s.p.y = 0.04; s.v.set(0, 0, 0) }
      if (obj.current) obj.current.position.copy(s.p)
    }
    if (glassy && s.landed === true) {
      shards.current.forEach((m, i) => {
        if (!m) return
        const v = s.shardV[i]
        const p = s.shardP[i]
        if (p.y > 0.01) { v.y -= 9.8 * dt; p.addScaledVector(v, dt) } else { p.y = 0.01; v.multiplyScalar(0.8) }
        m.visible = true
        m.position.copy(p)
        m.rotation.x += dt * v.length() * 3
      })
      if (puddle.current) {
        puddle.current.visible = true
        const k = Math.min(1, (s.t - 0.6) * 1.5)
        puddle.current.scale.setScalar(Math.max(0.01, k))
        puddle.current.position.set(s.p.x, 0.012, s.p.z)
      }
    }
    // fade out after a while
    const fade = THREE.MathUtils.clamp((7.5 - s.t) / 1.5, 0, 1)
    if (puddle.current) puddle.current.material.opacity = 0.75 * fade
    shards.current.forEach((m) => m && (m.material.opacity = fade))
    if (obj.current && s.landed === 'bounce') obj.current.scale.setScalar(Math.max(0.01, fade))
  })
  return (
    <>
      <mesh ref={obj} castShadow>
        {item === 'chai' ? <cylinderGeometry args={[0.04, 0.032, 0.1, 12]} /> : item === 'colddrink' ? <cylinderGeometry args={[0.035, 0.035, 0.2, 12]} /> : <boxGeometry args={[0.1, 0.08, 0.1]} />}
        <meshStandardMaterial color={ITEM_COLORS[item] || '#ccc'} />
      </mesh>
      {glassy && st.current.shardV.map((_, i) => (
        <mesh key={i} ref={(el) => (shards.current[i] = el)} visible={false}>
          <tetrahedronGeometry args={[0.025 + (i % 3) * 0.01]} />
          <meshStandardMaterial color={i % 3 ? '#e8f4ff' : ITEM_COLORS[item]} transparent opacity={1} metalness={0.3} roughness={0.1} />
        </mesh>
      ))}
      {glassy && (
        <mesh ref={puddle} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <circleGeometry args={[0.35, 24]} />
          <meshStandardMaterial color={item === 'chai' ? '#8a5428' : '#2a1206'} transparent opacity={0.75} roughness={0.1} depthWrite={false} />
        </mesh>
      )}
    </>
  )
}

// Camera shake + decay of shared fx values
export function Shake() {
  const last = useRef(new THREE.Vector3())
  useFrame(({ camera }, dt) => {
    camera.position.sub(last.current)
    const k = fx.shake
    last.current.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, 0)
    camera.position.add(last.current)
    fx.shake *= Math.exp(-6 * dt)
    fx.counter *= Math.exp(-7 * dt)
    if (fx.shake < 0.001) fx.shake = 0
  })
  return null
}
