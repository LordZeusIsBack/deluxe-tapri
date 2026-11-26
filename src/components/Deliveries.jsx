import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../store'
import { DEALERS } from '../data'
import { sfx } from '../audio'
import Person from './Person'

// Every purchase sends a dealer's cargo tempo down the road. It stops in front of the stall,
// the crate is tossed onto the footpath, stock is added, and the tempo drives off.
export default function Deliveries() {
  const deliveries = useGame((s) => s.deliveries)
  const [active, setActive] = useState([])
  const seen = useRef(new Set())

  useEffect(() => {
    const fresh = deliveries.filter((d) => !seen.current.has(d.id))
    if (!fresh.length) return
    fresh.forEach((d) => seen.current.add(d.id))
    setActive((a) => [...a, ...fresh.map((d, i) => ({ ...d, delay: (a.length + i) * 1.4 }))])
  }, [deliveries])

  return active.map((d) => (
    <Tempo key={d.id} d={d} onDone={() => setActive((a) => a.filter((x) => x.id !== d.id))} />
  ))
}

const STOP_X = -3.3
const LANE_Z = 4.2

function Tempo({ d, onDone }) {
  const g = useRef()
  const crate = useRef()
  const wheels = useRef([])
  const t = useRef(-d.delay)
  const dropped = useRef(false)
  const honked = useRef(false)
  const receive = useGame((s) => s.receiveDelivery)
  const dealer = DEALERS.find((x) => x.id === d.dealerId)

  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.05)
    const time = t.current
    if (!g.current || time < 0) { if (g.current) g.current.visible = false; return }
    g.current.visible = true
    let x
    const ARRIVE = 2.4
    if (time < ARRIVE) {
      const k = 1 - Math.pow(1 - time / ARRIVE, 3) // ease out
      x = THREE.MathUtils.lerp(-22, STOP_X, k)
    } else if (time < ARRIVE + 2.2) {
      x = STOP_X
      if (!honked.current) { honked.current = true; sfx.honk() }
      // crate toss arc onto the footpath beside the stall (local coords relative to the tempo)
      const k = THREE.MathUtils.clamp((time - ARRIVE - 0.3) / 0.8, 0, 1)
      if (crate.current && k > 0) {
        const lx = THREE.MathUtils.lerp(-0.6, 0.7, k)
        const lz = THREE.MathUtils.lerp(0, -3.0, k)
        const ly = THREE.MathUtils.lerp(1.0, 0.18, k) + Math.sin(k * Math.PI) * 1.4
        crate.current.position.set(lx, ly, lz)
        crate.current.rotation.set(k * Math.PI * 2, k * 3, 0)
        // squash on landing, then shrink away into the shop
        const after = time - ARRIVE - 1.1
        if (after > 0) crate.current.scale.set(1 + Math.sin(Math.min(after * 12, Math.PI)) * 0.25, Math.max(0, 1 - Math.max(0, after - 0.4) * 2), 1)
      }
      if (k >= 1 && !dropped.current) {
        dropped.current = true
        receive(d.id)
      }
    } else {
      const k = (time - ARRIVE - 2.2) / 2.5
      x = STOP_X + k * k * 24
      if (crate.current) crate.current.visible = false
      if (k > 1) { onDone(); return }
    }
    g.current.position.set(x, Math.abs(Math.sin(time * 20)) * 0.01, LANE_Z)
    wheels.current.forEach((w) => w && (w.rotation.y += dt * 12))
  })

  return (
    <group ref={g} visible={false}>
      {/* cargo bed */}
      <mesh position={[-0.6, 0.6, 0]} castShadow>
        <boxGeometry args={[1.4, 0.15, 1.1]} />
        <meshStandardMaterial color={d.color} />
      </mesh>
      {[0.55, -0.55].map((z) => (
        <mesh key={z} position={[-0.6, 0.8, z]}>
          <boxGeometry args={[1.4, 0.3, 0.05]} />
          <meshStandardMaterial color={d.color} />
        </mesh>
      ))}
      {/* cabin */}
      <mesh position={[0.4, 0.85, 0]} castShadow>
        <boxGeometry args={[0.7, 0.75, 1.0]} />
        <meshStandardMaterial color="#f7c600" />
      </mesh>
      <mesh position={[0.76, 0.95, 0]}>
        <boxGeometry args={[0.02, 0.4, 0.8]} />
        <meshStandardMaterial color="#aee0ff" transparent opacity={0.6} />
      </mesh>
      <group position={[0.35, 0.55, 0.2]} rotation={[0, Math.PI / 2, 0]} scale={0.7}>
        <Person skin="#8f5a35" shirt="#4a4a4a" pants="#2a2a2a" hat="cap" hatColor={d.color} />
      </group>
      {/* wheels */}
      {[[0.55, 0], [-0.9, 0.55], [-0.9, -0.55]].map(([x, z], i) => (
        <group key={i} position={[x, 0.2, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh ref={(el) => (wheels.current[i] = el)}>
            <cylinderGeometry args={[0.2, 0.2, 0.12, 12]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        </group>
      ))}
      {/* crate */}
      <group ref={crate} position={[-0.6, 1.0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.35, 0.4]} />
          <meshStandardMaterial color="#b8864b" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.52, 0.06, 0.42]} />
          <meshStandardMaterial color="#7a5530" />
        </mesh>
      </group>
      <Html position={[0, 1.9, 0]} center zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
        <div className="van-tag" style={{ borderColor: d.color }}>{dealer?.emoji} {d.label}</div>
      </Html>
    </group>
  )
}
