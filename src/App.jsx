import { Suspense, useRef, useMemo, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles, ScrollControls, Scroll, useScroll } from '@react-three/drei'
import * as THREE from 'three'
import './App.css'

function Jellyfish({ position, color, scale = 1, speed = 1 }) {
  const groupRef = useRef()
  const bellRef = useRef()
  const lightRef = useRef()
  const [hovered, setHovered] = useState(false)
  const tentacles = useMemo(() => [...Array(8)], [])

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed
    groupRef.current.position.y = position[1] + Math.sin(t) * 0.4
    groupRef.current.position.x = position[0] + Math.sin(t * 0.5) * 0.3
    bellRef.current.scale.y = 1 + Math.sin(t * 2) * 0.08

    const targetIntensity = hovered ? 3.5 : 1.5
    lightRef.current.intensity += (targetIntensity - lightRef.current.intensity) * 0.1
    bellRef.current.material.emissiveIntensity += ((hovered ? 1.6 : 0.8) - bellRef.current.material.emissiveIntensity) * 0.1

    const targetScale = hovered ? scale * 1.15 : scale
    groupRef.current.scale.x += (targetScale - groupRef.current.scale.x) * 0.1
    groupRef.current.scale.y += (targetScale - groupRef.current.scale.y) * 0.1
    groupRef.current.scale.z += (targetScale - groupRef.current.scale.z) * 0.1
  })

  return (
    <group
      ref={groupRef}
      position={position}
      scale={scale}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto' }}
    >
      <mesh ref={bellRef}>
        <sphereGeometry args={[0.7, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.8}
          transparent
          opacity={0.65}
          roughness={0.3}
        />
      </mesh>
      {tentacles.map((_, i) => {
        const angle = (i / tentacles.length) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.4, -0.7, Math.sin(angle) * 0.4]}>
            <cylinderGeometry args={[0.02, 0.01, 1.2, 6]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        )
      })}
      <pointLight ref={lightRef} color={color} intensity={1.5} distance={4} />
    </group>
  )
}

function Coral({ position, color }) {
  return (
    <group position={position}>
      {[...Array(5)].map((_, i) => (
        <mesh key={i} position={[Math.random() * 0.6 - 0.3, i * 0.3, Math.random() * 0.6 - 0.3]}>
          <coneGeometry args={[0.15 - i * 0.015, 0.5, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function Bubbles({ count = 40 }) {
  const meshRef = useRef()
  const data = useMemo(
    () =>
      [...Array(count)].map(() => ({
        x: (Math.random() - 0.5) * 12,
        z: (Math.random() - 0.5) * 8,
        y: Math.random() * -20,
        speed: 0.3 + Math.random() * 0.5,
        size: 0.03 + Math.random() * 0.06,
      })),
    [count]
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    data.forEach((b, i) => {
      b.y += delta * b.speed
      if (b.y > 3) b.y = -20
      dummy.position.set(b.x + Math.sin(state.clock.elapsedTime + i) * 0.2, b.y, b.z)
      dummy.scale.setScalar(b.size)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial color="#aaddff" transparent opacity={0.35} roughness={0} metalness={0.1} />
    </instancedMesh>
  )
}

function Fish({ startZ, color, y }) {
  const ref = useRef()
  useFrame((state) => {
    const t = (state.clock.elapsedTime * 0.4) % 20
    ref.current.position.x = -8 + t
    ref.current.position.y = y + Math.sin(state.clock.elapsedTime * 2) * 0.2
    ref.current.position.z = startZ
    ref.current.rotation.y = Math.PI / 2
  })
  return (
    <mesh ref={ref}>
      <coneGeometry args={[0.08, 0.3, 4]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
    </mesh>
  )
}

function MouseParallax() {
  const { camera } = useThree()
  const mouse = useRef({ x: 0, y: 0 })

  useMemo(() => {
    window.addEventListener('mousemove', (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1
    })
  }, [])

  useFrame(() => {
    camera.position.x += (mouse.current.x * 0.8 - camera.position.x) * 0.03
    camera.rotation.z += (-mouse.current.x * 0.03 - camera.rotation.z) * 0.03
  })

  return null
}

function OceanScene() {
  const scroll = useScroll()

  useFrame((state) => {
    const depth = scroll.offset
    state.scene.fog.color.setRGB(
      0.02 + (1 - depth) * 0.02,
      0.05 + (1 - depth) * 0.05,
      0.12 + (1 - depth) * 0.08
    )
    state.camera.position.y = -depth * 8
  })

  return (
    <>
      <fog attach="fog" args={['#020a18', 2, 18]} />
      <ambientLight intensity={0.15} color="#4477aa" />
      <directionalLight position={[0, 10, 5]} intensity={0.3} color="#88ccff" />

      <MouseParallax />

      <Jellyfish position={[-2, 1, -2]} color="#5ee8d8" scale={1.2} speed={0.6} />
      <Jellyfish position={[2, -1, -3]} color="#c77edb" scale={0.9} speed={0.8} />
      <Jellyfish position={[0, -4, -1]} color="#5eb3e8" scale={1.4} speed={0.5} />
      <Jellyfish position={[-3, -6, -2]} color="#e85e9c" scale={1} speed={0.7} />
      <Jellyfish position={[3, -8, -3]} color="#5ee88a" scale={1.1} speed={0.6} />
      <Jellyfish position={[-1, -11, -2]} color="#c77edb" scale={1.3} speed={0.5} />

      <Coral position={[-2.5, -13, -3]} color="#e8735e" />
      <Coral position={[2.5, -13, -2]} color="#5eb3e8" />
      <Coral position={[0, -13.3, -4]} color="#c77edb" />

      <Fish startZ={-1} color="#ffcc66" y={0} />
      <Fish startZ={-2.5} color="#66ccff" y={-5} />
      <Fish startZ={-1.5} color="#ff9966" y={-9} />

      <Bubbles count={50} />

      <Sparkles count={200} scale={20} size={1.2} speed={0.15} color="#88ccff" opacity={0.5} />
      <Sparkles count={80} scale={15} size={2} speed={0.1} color="#ffffff" opacity={0.3} />

      <mesh position={[0, -13.5, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 10]} />
        <meshStandardMaterial color="#0a1a2a" roughness={1} />
      </mesh>
    </>
  )
}

function OverlayText() {
  return (
    <Scroll html style={{ width: '100%' }}>
      <div className="section" style={{ top: '5vh' }}>
        <h1>THE DEEP</h1>
        <p>Scroll to descend · Hover the glow</p>
      </div>
      <div className="section" style={{ top: '110vh' }}>
        <h2>Bioluminescent life drifts in the dark</h2>
      </div>
      <div className="section" style={{ top: '220vh' }}>
        <h2>Deeper still, the pressure grows</h2>
      </div>
      <div className="section" style={{ top: '330vh' }}>
        <h2>Coral gardens glow at the ocean floor</h2>
      </div>
    </Scroll>
  )
}

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#020a18' }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }}>
        <Suspense fallback={null}>
          <ScrollControls pages={4} damping={0.4}>
            <OceanScene />
            <OverlayText />
          </ScrollControls>
        </Suspense>
      </Canvas>
    </div>
  )
}