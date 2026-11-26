import { useMemo } from 'react'
import * as THREE from 'three'

// A jointed low-poly person. Origin at the feet, facing +Z.
// Joints: hips → (thighs → knees), torso → (shoulders → elbows → hands), head (eyes, brows, mouth).
// `rig` (a ref object) is filled with joint refs + the skin material so animation code can drive it.
export default function Person({
  rig, skin = '#c48a5e', shirt = '#3b82c4', pants = '#2b3445', hair = '#1b1410', hat = null, hatColor = '#d64545',
  mustache = false, vest = false, belly = 1, scale = 1, rightHand = null, leftHand = null, extras = [],
}) {
  const set = (k) => (el) => { if (rig) rig.current[k] = el }
  const skinMat = useMemo(() => new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 }), [skin])
  if (rig) { rig.current.skinMat = skinMat; rig.current.baseSkin = rig.current.baseSkin || new THREE.Color(skin) }
  const sleeve = vest ? skin : shirt

  return (
    <group scale={scale}>
      <group ref={set('hips')} position={[0, 0.93, 0]}>
        {/* pelvis */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.34 * Math.min(belly, 1.15), 0.18, 0.21]} />
          <meshStandardMaterial color={pants} roughness={0.9} />
        </mesh>

        {/* legs */}
        {[-1, 1].map((s) => {
          const side = s < 0 ? 'l' : 'r'
          return (
            <group key={s} ref={set(side + 'Thigh')} position={[0.1 * s, -0.02, 0]}>
              <mesh position={[0, -0.22, 0]} castShadow>
                <capsuleGeometry args={[0.078, 0.3, 4, 10]} />
                <meshStandardMaterial color={pants} roughness={0.9} />
              </mesh>
              <group ref={set(side + 'Knee')} position={[0, -0.45, 0]}>
                <mesh position={[0, -0.21, 0]} castShadow>
                  <capsuleGeometry args={[0.066, 0.3, 4, 10]} />
                  <meshStandardMaterial color={pants} roughness={0.9} />
                </mesh>
                <mesh position={[0, -0.43, 0.05]} castShadow>
                  <boxGeometry args={[0.13, 0.07, 0.27]} />
                  <meshStandardMaterial color="#2a1c14" roughness={0.6} />
                </mesh>
              </group>
            </group>
          )
        })}

        {/* upper body */}
        <group ref={set('torso')} position={[0, 0.06, 0]}>
          <group ref={set('chest')}>
            <mesh position={[0, 0.3, 0]} scale={[Math.min(belly, 1.2), 1, 0.62 * belly]} castShadow>
              <capsuleGeometry args={[0.2, 0.28, 6, 14]} />
              <meshStandardMaterial color={vest ? '#f3f1ea' : shirt} roughness={0.85} />
            </mesh>
            {vest && (
              // gamcha draped over the shoulder
              <mesh position={[0.1, 0.4, 0.03]} rotation={[0, 0, 0.55]} castShadow>
                <boxGeometry args={[0.08, 0.55, 0.3]} />
                <meshStandardMaterial color={shirt} roughness={0.9} />
              </mesh>
            )}
            {!vest && (
              <mesh position={[0, 0.56, 0.06]} rotation={[0.3, 0, 0]}>
                <boxGeometry args={[0.16, 0.04, 0.08]} />
                <meshStandardMaterial color={shirt} roughness={0.9} />
              </mesh>
            )}
          </group>

          {/* arms */}
          {[-1, 1].map((s) => {
            const side = s < 0 ? 'l' : 'r'
            return (
              <group key={s} ref={set(side + 'Shoulder')} position={[0.27 * s * Math.min(belly, 1.15), 0.52, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.062, 0.2, 4, 10]} />
                  <meshStandardMaterial color={sleeve} roughness={0.85} />
                </mesh>
                <group ref={set(side + 'Elbow')} position={[0, -0.29, 0]}>
                  <mesh position={[0, -0.12, 0]} castShadow material={skinMat}>
                    <capsuleGeometry args={[0.052, 0.18, 4, 10]} />
                  </mesh>
                  <mesh position={[0, -0.28, 0.01]} material={skinMat} scale={[0.9, 1.1, 0.75]}>
                    <sphereGeometry args={[0.06, 10, 10]} />
                  </mesh>
                  <group ref={set(side + 'Hand')} position={[0, -0.3, 0.02]}>
                    {s > 0 ? rightHand : leftHand}
                  </group>
                </group>
              </group>
            )
          })}

          {/* neck + head */}
          <mesh position={[0, 0.62, 0]} material={skinMat}>
            <cylinderGeometry args={[0.06, 0.07, 0.1, 8]} />
          </mesh>
          <group ref={set('head')} position={[0, 0.74, 0]}>
            <mesh castShadow material={skinMat}>
              <sphereGeometry args={[0.17, 20, 16]} />
            </mesh>
            {/* jaw */}
            <mesh position={[0, -0.07, 0.03]} material={skinMat} scale={[1, 0.7, 1]}>
              <sphereGeometry args={[0.14, 14, 10]} />
            </mesh>
            {/* hair */}
            <mesh position={[0, 0.03, -0.01]} rotation={[-0.25, 0, 0]}>
              <sphereGeometry args={[0.178, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
              <meshStandardMaterial color={hair} roughness={1} />
            </mesh>
            {/* eyes */}
            {[-1, 1].map((s) => (
              <group key={s} position={[0.06 * s, 0.03, 0.148]}>
                <mesh scale={[1, 1, 0.5]}>
                  <sphereGeometry args={[0.03, 10, 10]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
                <mesh ref={set(s < 0 ? 'lEye' : 'rEye')} position={[0, 0, 0.012]}>
                  <sphereGeometry args={[0.017, 8, 8]} />
                  <meshStandardMaterial color="#111" />
                </mesh>
                {/* eyebrow */}
                <mesh ref={set(s < 0 ? 'lBrow' : 'rBrow')} position={[0, 0.05, 0.01]}>
                  <boxGeometry args={[0.06, 0.014, 0.012]} />
                  <meshStandardMaterial color={hair === '#bdbdbd' ? '#888' : '#1a1a1a'} />
                </mesh>
              </group>
            ))}
            {/* nose */}
            <mesh position={[0, -0.015, 0.17]} material={skinMat} scale={[0.8, 1, 1]}>
              <sphereGeometry args={[0.028, 8, 8]} />
            </mesh>
            {/* mouth (scaled open when talking/shouting) */}
            <mesh ref={set('mouth')} position={[0, -0.085, 0.152]} scale={[1, 0.25, 1]}>
              <sphereGeometry args={[0.032, 10, 8]} />
              <meshStandardMaterial color="#5a1a14" />
            </mesh>
            {mustache && (
              <mesh position={[0, -0.055, 0.158]}>
                <boxGeometry args={[0.13, 0.028, 0.03]} />
                <meshStandardMaterial color="#1a1a1a" />
              </mesh>
            )}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0.168 * s, 0, 0]} material={skinMat}>
                <sphereGeometry args={[0.035, 8, 8]} />
              </mesh>
            ))}
            {hat === 'cap' && (
              <group position={[0, 0.1, 0]}>
                <mesh>
                  <sphereGeometry args={[0.185, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color={hatColor} />
                </mesh>
                <mesh position={[0, 0, 0.17]} rotation={[0.15, 0, 0]}>
                  <boxGeometry args={[0.24, 0.02, 0.16]} />
                  <meshStandardMaterial color={hatColor} />
                </mesh>
              </group>
            )}
            {hat === 'topi' && (
              <mesh position={[0, 0.16, 0]}>
                <boxGeometry args={[0.3, 0.1, 0.18]} />
                <meshStandardMaterial color={hatColor} />
              </mesh>
            )}
            {extras.includes('glasses') && (
              <group position={[0, 0.035, 0.16]}>
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[0.062 * s, 0, 0]}>
                    <torusGeometry args={[0.038, 0.007, 6, 16]} />
                    <meshStandardMaterial color="#111" />
                  </mesh>
                ))}
                <mesh>
                  <boxGeometry args={[0.04, 0.008, 0.008]} />
                  <meshStandardMaterial color="#111" />
                </mesh>
              </group>
            )}
            {extras.includes('headphones') && (
              <group>
                <mesh position={[0, 0.02, 0]} rotation={[0, 0, 0]}>
                  <torusGeometry args={[0.19, 0.018, 8, 24, Math.PI]} />
                  <meshStandardMaterial color="#222" />
                </mesh>
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[0.185 * s, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.065, 0.065, 0.05, 16]} />
                    <meshStandardMaterial color="#6c3ce0" emissive="#6c3ce0" emissiveIntensity={0.6} />
                  </mesh>
                ))}
              </group>
            )}
            {extras.includes('helmet') && (
              <group>
                <mesh position={[0, 0.02, -0.01]}>
                  <sphereGeometry args={[0.215, 20, 16, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
                  <meshStandardMaterial color="#111" metalness={0.4} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.03, 0.12]} rotation={[-0.3, 0, 0]}>
                  <sphereGeometry args={[0.2, 16, 8, Math.PI / 2 - 0.9, 1.8, 1.1, 0.7]} />
                  <meshStandardMaterial color="#3a6ea5" transparent opacity={0.45} side={2} />
                </mesh>
                {/* action cam on top */}
                <mesh position={[0, 0.23, 0.02]}>
                  <boxGeometry args={[0.07, 0.05, 0.05]} />
                  <meshStandardMaterial color="#222" />
                </mesh>
                <mesh position={[0, 0.23, 0.047]}>
                  <circleGeometry args={[0.016, 12]} />
                  <meshStandardMaterial color="#4aa3ff" emissive="#4aa3ff" emissiveIntensity={1} />
                </mesh>
              </group>
            )}
            {extras.includes('bun') && (
              <mesh position={[0, 0.15, -0.1]}>
                <sphereGeometry args={[0.08, 12, 10]} />
                <meshStandardMaterial color={hair} roughness={1} />
              </mesh>
            )}
            {hat === 'dupatta' && (
              <mesh position={[0, 0.02, -0.03]} scale={[1, 1.15, 1]}>
                <sphereGeometry args={[0.2, 16, 12, Math.PI * 0.85, Math.PI * 1.3, 0, Math.PI / 1.6]} />
                <meshStandardMaterial color={hatColor} side={2} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </group>
  )
}
