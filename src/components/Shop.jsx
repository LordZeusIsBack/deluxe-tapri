import { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../store'
import { signTexture, posterTexture, menuTexture } from './textures'
import { nightFactor } from './time'
import { fx } from '../fx'

const WOOD = '#8a5a34'
const WOOD_DARK = '#5e3b21'
const PAINT = '#2f8f6b'

export default function Shop() {
  return (
    <group>
      <Stall />
      <Sign />
      <Awning />
      <Shelves />
      <Garlands />
      <Lights />
      <CounterItems />
      <Stove />
      <Upgrades />
    </group>
  )
}

function Stall() {
  return (
    <group>
      {/* raised floor */}
      <mesh position={[0, 0.06, -0.35]} receiveShadow>
        <boxGeometry args={[4.6, 0.12, 2.6]} />
        <meshStandardMaterial color="#7d7468" />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, -1.6]} receiveShadow>
        <boxGeometry args={[4.6, 3.2, 0.1]} />
        <meshStandardMaterial color="#e9d9b5" />
      </mesh>
      {/* side walls painted */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[2.3 * s, 1.6, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 3.2, 2.6]} />
          <meshStandardMaterial color={PAINT} />
        </mesh>
      ))}
      {/* roof */}
      <mesh position={[0, 3.25, -0.35]} castShadow>
        <boxGeometry args={[4.8, 0.12, 2.8]} />
        <meshStandardMaterial color="#6b6b6b" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* counter */}
      <mesh position={[0, 0.55, 0.95]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 1.1, 0.5]} />
        <meshStandardMaterial color={PAINT} />
      </mesh>
      {/* counter wooden top */}
      <mesh position={[0, 1.13, 0.95]} castShadow receiveShadow>
        <boxGeometry args={[4.65, 0.06, 0.62]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </mesh>
      {/* counter front decorative stripes */}
      {[0.3, 0.75].map((y) => (
        <mesh key={y} position={[0, y, 1.205]}>
          <boxGeometry args={[4.5, 0.06, 0.01]} />
          <meshStandardMaterial color="#ffd23f" />
        </mesh>
      ))}
      {/* front posts */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[2.25 * s, 1.6, 1.1]} castShadow>
          <boxGeometry args={[0.12, 3.2, 0.12]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
      ))}
      {/* poster + menu */}
      <mesh position={[-1.2, 2.1, -1.54]}>
        <planeGeometry args={[0.6, 0.75]} />
        <meshStandardMaterial map={posterTexture()} />
      </mesh>
      <mesh position={[2.24, 1.9, -0.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.6, 0.9]} />
        <meshStandardMaterial map={menuTexture()} />
      </mesh>
      {/* small mirror + calendar god-frame */}
      <mesh position={[1.4, 2.35, -1.54]}>
        <planeGeometry args={[0.35, 0.45]} />
        <meshStandardMaterial color="#ffb347" emissive="#ff8c00" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[1.4, 2.35, -1.53]}>
        <circleGeometry args={[0.1, 20]} />
        <meshStandardMaterial color="#ffef9e" emissive="#ffd000" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

function Sign() {
  const led = useGame((s) => s.upgrades.led)
  const bulbs = useRef([])
  const positions = useMemo(() => {
    const p = []
    for (let i = 0; i < 18; i++) p.push([-2.2 + (i * 4.4) / 17, 4.18])
    for (let i = 0; i < 18; i++) p.push([2.2 - (i * 4.4) / 17, 3.32])
    return p
  }, [])
  useFrame(({ clock }) => {
    if (!led) return
    const t = Math.floor(clock.elapsedTime * 8)
    bulbs.current.forEach((b, i) => {
      if (!b) return
      const on = (i + t) % 4 < 2
      b.material.emissiveIntensity = on ? 3 : 0.2
    })
  })
  return (
    <group position={[0, 0, 1.12]}>
      <mesh position={[0, 3.75, 0]} castShadow>
        <boxGeometry args={[4.5, 0.95, 0.08]} />
        <meshStandardMaterial color="#5e1410" />
      </mesh>
      <mesh position={[0, 3.75, 0.045]}>
        <planeGeometry args={[4.4, 0.88]} />
        <meshStandardMaterial map={signTexture()} emissive="#ffffff" emissiveMap={signTexture()} emissiveIntensity={led ? 0.9 : 0.25} />
      </mesh>
      {led && positions.map(([x, y], i) => (
        <mesh key={i} ref={(el) => (bulbs.current[i] = el)} position={[x, y, 0.07]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#fff6c0" emissive={i % 3 === 0 ? '#ff3b3b' : i % 3 === 1 ? '#3bff6b' : '#ffd23f'} emissiveIntensity={2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Awning() {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.x = 0.42 + Math.sin(clock.elapsedTime * 1.7) * 0.012
  })
  const stripes = 12
  return (
    <group ref={ref} position={[0, 3.15, 1.15]} rotation={[0.42, 0, 0]}>
      {Array.from({ length: stripes }).map((_, i) => (
        <mesh key={i} position={[-2.4 + (i + 0.5) * (4.8 / stripes), 0, 0.55]} castShadow>
          <boxGeometry args={[4.8 / stripes, 0.03, 1.1]} />
          <meshStandardMaterial color={i % 2 ? '#ffffff' : '#e8392b'} roughness={0.9} />
        </mesh>
      ))}
      {/* scalloped edge */}
      {Array.from({ length: stripes }).map((_, i) => (
        <mesh key={'e' + i} position={[-2.4 + (i + 0.5) * (4.8 / stripes), -0.06, 1.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color={i % 2 ? '#ffffff' : '#e8392b'} side={2} />
        </mesh>
      ))}
    </group>
  )
}

function Shelves() {
  const jars = useMemo(() => {
    const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff9f45', '#c77dff', '#f15bb5']
    const j = []
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) j.push({ x: -1.9 + i * 0.5 + (row ? 0.25 : 0), y: 1.55 + row * 0.55, c: colors[(i + row * 3) % colors.length] })
    }
    return j
  }, [])
  return (
    <group position={[0, 0, -1.35]}>
      {[1.38, 1.93, 2.48].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.05, 0.4]} />
          <meshStandardMaterial color={WOOD} />
        </mesh>
      ))}
      {jars.map((j, i) => (
        <group key={i} position={[j.x, j.y, 0]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.18, 14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} transparent opacity={0.45} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 12]} />
            <meshStandardMaterial color={j.c} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
            <meshStandardMaterial color="#d23b2f" />
          </mesh>
        </group>
      ))}
      {/* cigarette carton stacks top shelf */}
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={'c' + i} position={[-1.8 + i * 0.25, 2.62, 0]}>
          <boxGeometry args={[0.2, 0.22, 0.1]} />
          <meshStandardMaterial color={i % 2 ? '#f2f2f2' : '#c0392b'} />
        </mesh>
      ))}
    </group>
  )
}

function Garlands() {
  const refs = useRef([])
  const xs = [-2.0, -1.55, 1.55, 2.0]
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(clock.elapsedTime * 1.4 + i) * 0.06
    })
  })
  const colors = ['#ff3b3b', '#ffd23f', '#2bd96b', '#3b8bff', '#ff7a1a', '#c34bff']
  return (
    <group>
      {xs.map((x, gi) => (
        <group key={gi} ref={(el) => (refs.current[gi] = el)} position={[x, 3.15, 0.85]}>
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 1.2]} />
            <meshStandardMaterial color="#333" />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={i} position={[0, -0.1 - i * 0.14, 0]} rotation={[0, (i % 2) * 0.5, 0]} castShadow>
              <boxGeometry args={[0.12, 0.13, 0.015]} />
              <meshStandardMaterial color={colors[(i + gi) % colors.length]} metalness={0.5} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Lights() {
  const tube = useRef()
  const bulb = useRef()
  const light = useRef()
  const glow = useRef()
  useFrame(({ clock }) => {
    const n = nightFactor(useGame.getState().time)
    const flicker = n > 0.2 && Math.random() < 0.015 ? 0.3 : 1
    if (light.current) light.current.intensity = (0.6 + n * 9) * flicker
    if (tube.current) tube.current.material.emissiveIntensity = (0.5 + n * 2.5) * flicker
    if (bulb.current) bulb.current.material.emissiveIntensity = 0.6 + n * 3
    if (glow.current) glow.current.intensity = n * 5
    void clock
  })
  return (
    <group>
      {/* tube light on back wall */}
      <mesh ref={tube} position={[0, 2.95, -1.5]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 10]} />
        <meshStandardMaterial color="#ffffff" emissive="#eaf6ff" emissiveIntensity={1} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 2.6, -0.4]} intensity={1} distance={7} decay={1.5} color="#f2f8ff" />
      {/* hanging bulb at front */}
      <group position={[0.6, 3.15, 0.75]}>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.4]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh ref={bulb} position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#fff0b0" emissive="#ffcc55" emissiveIntensity={1} toneMapped={false} />
        </mesh>
        <pointLight ref={glow} position={[0, -0.5, 0.2]} intensity={0} distance={6} decay={1.6} color="#ffbb55" castShadow={false} />
      </group>
    </group>
  )
}

// ---------- Clickable stock on the counter ----------
function Hoverable({ onClick, children, position }) {
  const [hover, setHover] = useState(false)
  const ref = useRef()
  useFrame((_, dt) => {
    if (!ref.current) return
    const target = hover ? 1.15 : 1
    const s = THREE.MathUtils.damp(ref.current.scale.x, target, 12, dt)
    ref.current.scale.setScalar(s)
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, position[1] + (hover ? 0.04 : 0), 12, dt)
  })
  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
    >
      {children}
    </group>
  )
}

const TOP = 1.16

function CounterItems() {
  const stock = useGame((s) => s.stock)
  const menu = useGame((s) => s.menu)
  const add = useGame((s) => s.addToTray)
  const show = (k) => menu.includes(k) || stock[k] > 0
  const rattle = useRef()
  useFrame(() => {
    if (!rattle.current) return
    const k = fx.counter
    rattle.current.position.y = TOP + (k > 0.02 ? Math.random() * 0.025 * k : 0)
    rattle.current.rotation.z = k > 0.02 ? (Math.random() - 0.5) * 0.015 * k : 0
  })

  return (
    <group ref={rattle} position={[0, TOP, 0.92]}>
      {/* chai glasses on a steel tray */}
      {show('chai') && (
        <Hoverable position={[-1.3, 0, 0]} onClick={() => add('chai')}>
          <Plate r={0.2} />
          {Array.from({ length: Math.min(stock.chai, 9) }).map((_, i) => (
            <group key={i} position={[((i % 3) - 1) * 0.1, 0.05, (Math.floor(i / 3) - 1) * 0.1]}>
              <mesh>
                <cylinderGeometry args={[0.04, 0.032, 0.1, 12]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.35} roughness={0.05} />
              </mesh>
              <mesh position={[0, -0.01, 0]}>
                <cylinderGeometry args={[0.036, 0.03, 0.07, 12]} />
                <meshStandardMaterial color="#b9773a" />
              </mesh>
            </group>
          ))}
        </Hoverable>
      )}
      {show('cigarette') && (
        <Hoverable position={[-0.75, 0, 0]} onClick={() => add('cigarette')}>
          {Array.from({ length: Math.min(Math.ceil(stock.cigarette / 5), 6) }).map((_, i) => (
            <group key={i} position={[(i % 3 - 1) * 0.09, 0.06 + Math.floor(i / 3) * 0.12, 0]} rotation={[0, (i - 2) * 0.08, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.08, 0.12, 0.035]} />
                <meshStandardMaterial color="#f5f5f0" />
              </mesh>
              <mesh position={[0, 0.035, 0.0185]}>
                <planeGeometry args={[0.08, 0.05]} />
                <meshStandardMaterial color="#c0262b" />
              </mesh>
            </group>
          ))}
          {/* lighter rope — classic tapri touch */}
          <mesh position={[0.18, 0.15, -0.05]}>
            <cylinderGeometry args={[0.006, 0.006, 0.3]} />
            <meshStandardMaterial color="#c96" />
          </mesh>
          <mesh position={[0.18, 0.31, -0.05]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshStandardMaterial color="#ff5500" emissive="#ff3300" emissiveIntensity={2} toneMapped={false} />
          </mesh>
        </Hoverable>
      )}
      {show('paan') && (
        <Hoverable position={[-0.25, 0, 0]} onClick={() => add('paan')}>
          <Plate r={0.19} color="#c0c0c0" />
          {Array.from({ length: Math.min(stock.paan, 7) }).map((_, i) => {
            const a = (i / 7) * Math.PI * 2
            const r = i === 0 ? 0 : 0.11
            return (
              <mesh key={i} position={[Math.cos(a) * r, 0.05, Math.sin(a) * r]} rotation={[0, a, Math.PI / 2]} castShadow>
                <coneGeometry args={[0.035, 0.1, 4]} />
                <meshStandardMaterial color="#3a9b2e" roughness={0.5} />
              </mesh>
            )
          })}
        </Hoverable>
      )}
      {show('samosa') && (
        <Hoverable position={[0.25, 0, 0]} onClick={() => add('samosa')}>
          <Plate r={0.19} color="#e6e1d3" />
          {Array.from({ length: Math.min(stock.samosa, 6) }).map((_, i) => (
            <mesh key={i} position={[((i % 3) - 1) * 0.1, 0.06 + Math.floor(i / 3) * 0.05, (Math.floor(i / 3) - 0.5) * 0.09]} rotation={[0, i, 0]} castShadow>
              <coneGeometry args={[0.06, 0.09, 3]} />
              <meshStandardMaterial color="#d99a3e" roughness={0.8} />
            </mesh>
          ))}
        </Hoverable>
      )}
      {show('biscuit') && (
        <Hoverable position={[0.75, 0, 0]} onClick={() => add('biscuit')}>
          {Array.from({ length: Math.min(Math.ceil(stock.biscuit / 2), 6) }).map((_, i) => (
            <mesh key={i} position={[0, 0.025 + i * 0.05, 0]} rotation={[0, i * 0.15, 0]} castShadow>
              <boxGeometry args={[0.2, 0.045, 0.1]} />
              <meshStandardMaterial color={i % 2 ? '#f2c14e' : '#e8a93b'} />
            </mesh>
          ))}
        </Hoverable>
      )}
      {show('colddrink') && (
        <Hoverable position={[1.3, 0, 0]} onClick={() => add('colddrink')}>
          {Array.from({ length: Math.min(stock.colddrink, 6) }).map((_, i) => (
            <group key={i} position={[((i % 3) - 1) * 0.09, 0, (Math.floor(i / 3) - 0.5) * 0.09]}>
              <mesh position={[0, 0.08, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 0.16, 12]} />
                <meshStandardMaterial color="#3b1a0a" roughness={0.2} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.05, 12]} />
                <meshStandardMaterial color="#d62828" />
              </mesh>
              <mesh position={[0, 0.19, 0]}>
                <cylinderGeometry args={[0.012, 0.03, 0.06, 10]} />
                <meshStandardMaterial color="#3b1a0a" />
              </mesh>
            </group>
          ))}
        </Hoverable>
      )}
      {show('bunmaska') && (
        <Hoverable position={[1.8, 0, 0]} onClick={() => add('bunmaska')}>
          <Plate r={0.17} />
          {Array.from({ length: Math.min(stock.bunmaska, 5) }).map((_, i) => (
            <mesh key={i} position={[((i % 3) - 1) * 0.09, 0.05 + Math.floor(i / 3) * 0.05, 0]} scale={[1, 0.6, 1]} castShadow>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#e2a24f" />
            </mesh>
          ))}
        </Hoverable>
      )}
    </group>
  )
}

function Plate({ r = 0.2, color = '#cfd3d6' }) {
  return (
    <mesh position={[0, 0.005, 0]} receiveShadow>
      <cylinderGeometry args={[r, r * 0.9, 0.015, 24]} />
      <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
    </mesh>
  )
}

// ---------- Stove + patila ----------
function Stove() {
  const brewing = useGame((s) => s.brewing)
  const brew = useGame((s) => s.brew)
  const kits = useGame((s) => s.chaiKit)
  const flame = useRef()
  const pot = useRef()
  const steam = useRef([])
  const [hover, setHover] = useState(false)
  const seeds = useMemo(() => Array.from({ length: 10 }, () => Math.random()), [])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const on = !!useGame.getState().brewing
    if (flame.current) {
      const s = on ? 1 + Math.sin(t * 30) * 0.15 : 0.35
      flame.current.scale.set(s, on ? 1 + Math.sin(t * 23) * 0.25 : 0.4, s)
    }
    if (pot.current) {
      pot.current.position.x = on ? Math.sin(t * 40) * 0.006 : 0
      pot.current.rotation.z = on ? Math.sin(t * 33) * 0.02 : 0
    }
    steam.current.forEach((m, i) => {
      if (!m) return
      const life = ((t * 0.6 + seeds[i]) % 1)
      const rate = on ? 1 : 0.25
      m.visible = on || i < 3
      m.position.set(Math.sin(t + i) * 0.05 * life, 0.25 + life * 0.8, Math.cos(t * 1.3 + i) * 0.04)
      m.scale.setScalar((0.05 + life * 0.12) * rate * (on ? 1 : 0.8))
      m.material.opacity = (1 - life) * (on ? 0.5 : 0.25)
    })
    void dt
  })

  return (
    <group
      position={[-1.88, TOP, 0.88]}
      onClick={(e) => { e.stopPropagation(); brew() }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
    >
      {/* stove body */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.12, 16]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.6} roughness={0.4} emissive={hover ? '#442200' : '#000'} />
      </mesh>
      <mesh ref={flame} position={[0, 0.17, 0]}>
        <coneGeometry args={[0.1, 0.14, 12, 1, true]} />
        <meshStandardMaterial color="#3b7bff" emissive={brewing ? '#ff7a1a' : '#3b7bff'} emissiveIntensity={2.5} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      {/* patila */}
      <group ref={pot} position={[0, 0.3, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.15, 0.13, 0.2, 20, 1, true]} />
          <meshStandardMaterial color="#c8ccd0" metalness={0.85} roughness={0.25} side={2} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.01, 20]} />
          <meshStandardMaterial color="#9aa0a6" metalness={0.8} />
        </mesh>
        {(brewing || kits > 0) && (
          <mesh position={[0, brewing ? 0.06 : -0.04, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.01, 20]} />
            <meshStandardMaterial color={brewing ? '#b06a2c' : '#efe9d8'} />
          </mesh>
        )}
        {/* handle */}
        <mesh position={[0.22, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.16]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>
      {/* steam */}
      {seeds.map((_, i) => (
        <mesh key={i} ref={(el) => (steam.current[i] = el)}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

// ---------- Upgrade props ----------
function Upgrades() {
  const up = useGame((s) => s.upgrades)
  const radio = useRef()
  const notes = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (radio.current) radio.current.scale.setScalar(1 + Math.abs(Math.sin(t * 6)) * 0.05)
    notes.current.forEach((n, i) => {
      if (!n) return
      const life = (t * 0.5 + i / 3) % 1
      n.position.set(0.1 + Math.sin(t * 2 + i) * 0.1, 0.2 + life * 0.6, 0)
      n.material.opacity = 1 - life
    })
  })
  return (
    <group>
      {up.radio && (
        <group position={[1.6, 1.42, -1.35]}>
          <group ref={radio}>
            <mesh castShadow>
              <boxGeometry args={[0.4, 0.22, 0.14]} />
              <meshStandardMaterial color="#7a3e1d" />
            </mesh>
            <mesh position={[-0.08, 0.11, 0.072]}>
              <circleGeometry args={[0.07, 16]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0.1, 0.11, 0.072]}>
              <planeGeometry args={[0.12, 0.06]} />
              <meshStandardMaterial color="#ffd23f" emissive="#ffaa00" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.15, 0.25, 0]} rotation={[0, 0, -0.4]}>
              <cylinderGeometry args={[0.005, 0.005, 0.3]} />
              <meshStandardMaterial color="#aaa" metalness={1} />
            </mesh>
          </group>
          {[0, 1, 2].map((i) => (
            <mesh key={i} ref={(el) => (notes.current[i] = el)}>
              <sphereGeometry args={[0.03, 8, 8]} />
              <meshStandardMaterial color="#ffffff" emissive="#ff66cc" emissiveIntensity={1.5} transparent />
            </mesh>
          ))}
        </group>
      )}
      {up.bench && (
        <group position={[3.4, 0, 1.6]} rotation={[0, -0.25, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.08, 0.45]} />
            <meshStandardMaterial color={WOOD} />
          </mesh>
          {[-0.7, 0.7].map((x) => [-0.15, 0.15].map((z) => (
            <mesh key={x + '' + z} position={[x, 0.22, z]} castShadow>
              <boxGeometry args={[0.07, 0.45, 0.07]} />
              <meshStandardMaterial color={WOOD_DARK} />
            </mesh>
          )))}
        </group>
      )}
      {up.burner && (
        <mesh position={[-1.88, TOP + 0.005, 0.88]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 0.22, 24]} />
          <meshStandardMaterial color="#ff7a1a" emissive="#ff4400" emissiveIntensity={1} />
        </mesh>
      )}
    </group>
  )
}
