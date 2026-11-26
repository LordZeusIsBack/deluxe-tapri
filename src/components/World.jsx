import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../store'
import { windowTexture } from './textures'
import { nightFactor } from './time'

export default function World() {
  return (
    <group>
      <Ground />
      <Buildings />
      <Trees />
      <StreetLamps />
      <Traffic />
      <Cow position={[6.2, 0, 2.6]} />
      <Dog />
    </group>
  )
}

function Ground() {
  const dashes = useMemo(() => Array.from({ length: 16 }, (_, i) => -30 + i * 4), [])
  return (
    <group>
      {/* dirt/back lot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -6]} receiveShadow>
        <planeGeometry args={[80, 20]} />
        <meshStandardMaterial color="#b99b72" roughness={1} />
      </mesh>
      {/* footpath */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 1.9]} receiveShadow>
        <planeGeometry args={[80, 3]} />
        <meshStandardMaterial color="#a79e90" roughness={1} />
      </mesh>
      {/* curb */}
      <mesh position={[0, 0.04, 3.42]} receiveShadow>
        <boxGeometry args={[80, 0.1, 0.15]} />
        {/* yellow-black kerb paint is everywhere in India */}
        <meshStandardMaterial color="#e8c547" />
      </mesh>
      {/* road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 8.5]} receiveShadow>
        <planeGeometry args={[80, 10]} />
        <meshStandardMaterial color="#45464c" roughness={0.95} />
      </mesh>
      {dashes.map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.002, 7]}>
          <planeGeometry args={[2, 0.15]} />
          <meshStandardMaterial color="#f2f2f2" />
        </mesh>
      ))}
    </group>
  )
}

function Buildings() {
  const blds = useMemo(() => {
    const out = []
    let x = -26
    let i = 0
    while (x < 26) {
      const w = 3 + ((i * 37) % 5) * 0.6
      const h = 5 + ((i * 53) % 7) * 1.1
      if (Math.abs(x + w / 2) > 3.4) out.push({ x: x + w / 2, w, h, i })
      x += w + 0.2
      i++
    }
    return out
  }, [])
  return (
    <group position={[0, 0, -5.5]}>
      {blds.map((b) => (
        <group key={b.i} position={[b.x, b.h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, 4]} />
            <meshStandardMaterial map={windowTexture(b.i)} />
          </mesh>
          <mesh position={[0, b.h / 2 + 0.15, 0]}>
            <boxGeometry args={[b.w + 0.2, 0.3, 4.2]} />
            <meshStandardMaterial color="#8d8d8d" />
          </mesh>
          {/* water tank on roof */}
          {b.i % 3 === 0 && (
            <mesh position={[b.w * 0.2, b.h / 2 + 0.7, 0]}>
              <cylinderGeometry args={[0.5, 0.5, 0.8, 16]} />
              <meshStandardMaterial color="#222" />
            </mesh>
          )}
        </group>
      ))}
      {/* behind the stall: plain wall */}
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[6.8, 5, 4]} />
        <meshStandardMaterial color="#d8c39a" />
      </mesh>
    </group>
  )
}

function Tree({ position, s = 1 }) {
  const top = useRef()
  useFrame(({ clock }) => {
    if (top.current) top.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + position[0]) * 0.03
  })
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.25, 2.4, 8]} />
        <meshStandardMaterial color="#6b4a2b" />
      </mesh>
      <group ref={top} position={[0, 2.6, 0]}>
        {[[0, 0.4, 0, 1.2], [0.7, 0, 0.2, 0.9], [-0.7, 0.1, -0.1, 0.95], [0, -0.1, 0.6, 0.85]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={i % 2 ? '#3f8f3a' : '#4fa846'} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Trees() {
  return (
    <group>
      <Tree position={[-5.2, 0, 1.0]} s={1.1} />
      <Tree position={[9, 0, 1.2]} s={1.2} />
      <Tree position={[-12, 0, 1.1]} />
      <Tree position={[15, 0, 1.0]} s={0.9} />
    </group>
  )
}

function StreetLamps() {
  const bulbs = useRef([])
  const lights = useRef([])
  useFrame(() => {
    const n = nightFactor(useGame.getState().time)
    bulbs.current.forEach((b) => b && (b.material.emissiveIntensity = 0.2 + n * 4))
    lights.current.forEach((l) => l && (l.intensity = n * 14))
  })
  return (
    <group>
      {[-8, 8].map((x, i) => (
        <group key={x} position={[x, 0, 3.2]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 4.4, 8]} />
            <meshStandardMaterial color="#555" metalness={0.6} />
          </mesh>
          <mesh position={[0, 4.4, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.8]} />
            <meshStandardMaterial color="#555" />
          </mesh>
          <mesh ref={(el) => (bulbs.current[i] = el)} position={[0, 4.3, 0.8]}>
            <boxGeometry args={[0.35, 0.1, 0.2]} />
            <meshStandardMaterial color="#fff6d0" emissive="#ffd27a" emissiveIntensity={0.2} toneMapped={false} />
          </mesh>
          <pointLight ref={(el) => (lights.current[i] = el)} position={[0, 4, 1]} intensity={0} distance={10} decay={1.4} color="#ffcf7a" />
        </group>
      ))}
    </group>
  )
}

// ---------- Traffic ----------
function Wheel({ position, r = 0.18 }) {
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.12, 14]} />
      <meshStandardMaterial color="#151515" />
    </mesh>
  )
}

export function AutoRickshaw({ body = '#1f8a3b', top = '#f7c600' }) {
  return (
    <group>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.5, 0.55, 1.1]} />
        <meshStandardMaterial color={body} />
      </mesh>
      <mesh position={[0.15, 1.15, 0]} castShadow>
        <boxGeometry args={[1.3, 0.1, 1.15]} />
        <meshStandardMaterial color={top} />
      </mesh>
      <mesh position={[0.8, 0.95, 0]} castShadow>
        <boxGeometry args={[0.1, 0.55, 0.9]} />
        <meshStandardMaterial color="#9fd3ff" transparent opacity={0.5} />
      </mesh>
      {[[-0.5, 0.9, 0.55], [-0.5, 0.9, -0.55]].map((p, i) => (
        <mesh key={i} position={p}>
          <boxGeometry args={[0.06, 0.5, 0.06]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      <mesh position={[-0.65, 0.85, 0]}>
        <boxGeometry args={[0.1, 0.6, 1.1]} />
        <meshStandardMaterial color={top} />
      </mesh>
      <Wheel position={[0.75, 0.18, 0]} />
      <Wheel position={[-0.5, 0.18, 0.55]} />
      <Wheel position={[-0.5, 0.18, -0.55]} />
      <mesh position={[0.82, 0.62, 0]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#fff" emissive="#ffffaa" emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

function Car({ color = '#d33' }) {
  return (
    <group>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2.4, 0.5, 1.2]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[-0.1, 0.88, 0]} castShadow>
        <boxGeometry args={[1.3, 0.4, 1.1]} />
        <meshStandardMaterial color="#cfe6f5" metalness={0.3} roughness={0.1} />
      </mesh>
      {[[0.8, 0.6], [0.8, -0.6], [-0.8, 0.6], [-0.8, -0.6]].map(([x, z], i) => <Wheel key={i} position={[x, 0.2, z]} r={0.22} />)}
    </group>
  )
}

function Bus() {
  return (
    <group>
      <mesh position={[0, 1.3, 0]} castShadow>
        <boxGeometry args={[6, 2.2, 1.9]} />
        <meshStandardMaterial color="#c0392b" />
      </mesh>
      <mesh position={[0, 1.7, 0.96]}>
        <planeGeometry args={[5.4, 0.7]} />
        <meshStandardMaterial color="#9fd3ff" />
      </mesh>
      <mesh position={[0, 0.7, 0.96]}>
        <planeGeometry args={[6, 0.2]} />
        <meshStandardMaterial color="#f1c40f" />
      </mesh>
      {[2, -2].map((x) => [0.9, -0.9].map((z) => <Wheel key={x + '' + z} position={[x, 0.3, z]} r={0.35} />))}
    </group>
  )
}

function Traffic() {
  const vehicles = useMemo(() => [
    { kind: 'auto', lane: 6.0, speed: 4.2, offset: 0, dir: 1 },
    { kind: 'car', lane: 8.3, speed: -6, offset: 10, dir: -1, color: '#2e86de' },
    { kind: 'auto', lane: 8.3, speed: -3.6, offset: 30, dir: -1, body: '#222', top: '#f7c600' },
    { kind: 'bus', lane: 6.0, speed: 3, offset: 40, dir: 1 },
    { kind: 'car', lane: 6.0, speed: 5.5, offset: 22, dir: 1, color: '#f5f5f5' },
  ], [])
  const refs = useRef([])
  const honkT = useRef(0)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    vehicles.forEach((v, i) => {
      const g = refs.current[i]
      if (!g) return
      const span = 70
      let x = ((v.offset + t * v.speed) % span + span) % span - span / 2
      g.position.set(x, Math.abs(Math.sin(t * 12 + i)) * 0.015, v.lane)
      g.rotation.y = v.dir > 0 ? 0 : Math.PI
    })
    void honkT
  })
  return (
    <group>
      {vehicles.map((v, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)}>
          {v.kind === 'auto' && <AutoRickshaw body={v.body} top={v.top} />}
          {v.kind === 'car' && <Car color={v.color} />}
          {v.kind === 'bus' && <Bus />}
        </group>
      ))}
    </group>
  )
}

// ---------- Street animals ----------
function Cow({ position }) {
  const tail = useRef()
  const head = useRef()
  const jaw = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (tail.current) tail.current.rotation.z = Math.sin(t * 2.2) * 0.5
    if (head.current) head.current.rotation.y = Math.sin(t * 0.4) * 0.4
    if (jaw.current) jaw.current.position.y = -0.12 + Math.abs(Math.sin(t * 5)) * 0.02 // chewing
  })
  return (
    <group position={position} rotation={[0, -0.5, 0]}>
      {/* body lying down */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.4, 0.6, 0.75]} />
        <meshStandardMaterial color="#f3efe6" />
      </mesh>
      <mesh position={[0.2, 0.55, 0.38]}>
        <circleGeometry args={[0.18, 12]} />
        <meshStandardMaterial color="#5a4636" />
      </mesh>
      {/* hump */}
      <mesh position={[0.5, 0.78, 0]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshStandardMaterial color="#f3efe6" />
      </mesh>
      {/* folded legs */}
      {[[-0.4, 0.4], [0.4, 0.4], [-0.4, -0.4], [0.4, -0.4]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.1, z]}>
          <boxGeometry args={[0.45, 0.18, 0.18]} />
          <meshStandardMaterial color="#e8e2d6" />
        </mesh>
      ))}
      <group ref={head} position={[0.85, 0.75, 0]}>
        <mesh position={[0.2, 0, 0]} castShadow>
          <boxGeometry args={[0.45, 0.3, 0.3]} />
          <meshStandardMaterial color="#f3efe6" />
        </mesh>
        <mesh ref={jaw} position={[0.4, -0.12, 0]}>
          <boxGeometry args={[0.15, 0.12, 0.24]} />
          <meshStandardMaterial color="#d9a59a" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.05, 0.22, 0.13 * s]} rotation={[0.5 * s, 0, 0]}>
            <coneGeometry args={[0.04, 0.25, 6]} />
            <meshStandardMaterial color="#6d5a45" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={'e' + s} position={[0.32, 0.06, 0.155 * s]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        ))}
        {/* garland of marigold */}
        <mesh position={[-0.02, -0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.17, 0.035, 6, 14]} />
          <meshStandardMaterial color="#ff9f1a" />
        </mesh>
      </group>
      <group ref={tail} position={[-0.7, 0.6, 0]}>
        <mesh position={[-0.05, -0.2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.4]} />
          <meshStandardMaterial color="#e8e2d6" />
        </mesh>
        <mesh position={[-0.05, -0.42, 0]}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#3a3a3a" />
        </mesh>
      </group>
    </group>
  )
}

function Dog() {
  const ref = useRef()
  const legs = useRef([])
  const tail = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (!ref.current) return
    // wanders back and forth along the footpath, pausing near the shop for biscuits
    const cycle = t % 30
    let x, moving = true
    if (cycle < 10) x = -14 + cycle * 1.0
    else if (cycle < 16) { x = -4; moving = false }
    else x = -4 - (cycle - 16) * 0.72
    const dir = cycle < 10 ? 1 : -1
    ref.current.position.set(x, 0, 2.95)
    ref.current.rotation.y = moving ? (dir > 0 ? 0 : Math.PI) : 0.9 + Math.sin(t) * 0.2
    legs.current.forEach((l, i) => l && (l.rotation.z = moving ? Math.sin(t * 14 + (i % 2) * Math.PI) * 0.6 : 0))
    if (tail.current) tail.current.rotation.y = Math.sin(t * (moving ? 10 : 18)) * 0.6
  })
  return (
    <group ref={ref} scale={0.8}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.6, 0.22, 0.22]} />
        <meshStandardMaterial color="#c58a4a" />
      </mesh>
      <mesh position={[0.36, 0.55, 0]} castShadow>
        <boxGeometry args={[0.22, 0.2, 0.2]} />
        <meshStandardMaterial color="#c58a4a" />
      </mesh>
      <mesh position={[0.5, 0.5, 0]}>
        <boxGeometry args={[0.12, 0.09, 0.12]} />
        <meshStandardMaterial color="#a06a35" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.33, 0.68, 0.07 * s]}>
          <coneGeometry args={[0.04, 0.1, 4]} />
          <meshStandardMaterial color="#7a4e25" />
        </mesh>
      ))}
      {[[0.22, 0.08], [0.22, -0.08], [-0.22, 0.08], [-0.22, -0.08]].map(([x, z], i) => (
        <group key={i} ref={(el) => (legs.current[i] = el)} position={[x, 0.3, z]}>
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.06, 0.3, 0.06]} />
            <meshStandardMaterial color="#b07a40" />
          </mesh>
        </group>
      ))}
      <group ref={tail} position={[-0.3, 0.48, 0]} rotation={[0, 0, 0.8]}>
        <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.03, 0.22]} />
          <meshStandardMaterial color="#c58a4a" />
        </mesh>
      </group>
    </group>
  )
}
