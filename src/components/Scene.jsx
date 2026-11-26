import { useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../store'
import { dayProgress, nightFactor, skyColor } from './time'
import World from './World'
import Shop from './Shop'
import Shopkeeper from './Shopkeeper'
import Customers from './Customers'
import Deliveries from './Deliveries'
import { Floaters, CoinBurst, KnockOver, Shake } from './Effects'

export default function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0.8, 4.4, 10.8], fov: 42, near: 0.1, far: 200 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <GameLoop />
      <DayLighting />
      <World />
      <Shop />
      <Shopkeeper />
      <Customers />
      <Deliveries />
      <Floaters />
      <CoinBurst />
      <KnockOver />
      <Shake />
      <CameraRig />
    </Canvas>
  )
}

// Drives game logic at 10 Hz (keeps React re-renders cheap)
function GameLoop() {
  const acc = useRef(0)
  const three = useThree()
  if (import.meta.env.DEV) window.__three = three
  useFrame((_, dt) => {
    acc.current += Math.min(dt, 0.1)
    if (acc.current >= 0.1) {
      useGame.getState().tick(acc.current)
      acc.current = 0
    }
  })
  return null
}

function DayLighting() {
  const sun = useRef()
  const amb = useRef()
  const hemi = useRef()
  const { scene } = useThree()
  const fogColor = useRef(new THREE.Color())
  if (!scene.background) scene.background = new THREE.Color('#9fd3f7')
  if (!scene.fog) scene.fog = new THREE.Fog('#9fd3f7', 22, 60)

  useFrame(() => {
    const time = useGame.getState().time
    const p = dayProgress(time)
    const n = nightFactor(time)
    skyColor(time, scene.background)
    fogColor.current.copy(scene.background)
    scene.fog.color.copy(fogColor.current)
    if (sun.current) {
      const a = THREE.MathUtils.lerp(-0.2, Math.PI + 0.2, p)
      sun.current.position.set(Math.cos(a) * -14, Math.max(1.5, Math.sin(a) * 16), 8)
      sun.current.intensity = THREE.MathUtils.lerp(2.6, 0.05, n)
      sun.current.color.set(p > 0.62 ? '#ffb070' : '#fff4e0')
    }
    if (amb.current) amb.current.intensity = THREE.MathUtils.lerp(0.55, 0.18, n)
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(0.6, 0.15, n)
  })

  return (
    <>
      <ambientLight ref={amb} intensity={0.55} />
      <hemisphereLight ref={hemi} args={['#cfe8ff', '#8a6d4a', 0.6]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[-8, 12, 8]}
        intensity={2.6}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />
    </>
  )
}

function CameraRig() {
  return (
    <OrbitControls
      target={[0, 1.35, 1.2]}
      enablePan={false}
      minDistance={5}
      maxDistance={14}
      minPolarAngle={0.9}
      maxPolarAngle={1.5}
      minAzimuthAngle={-0.8}
      maxAzimuthAngle={0.8}
      enableDamping
      dampingFactor={0.08}
    />
  )
}
