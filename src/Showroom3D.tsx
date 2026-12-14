// Original, stylised naked-bike study built from primitives (no licensed KTM model available).
// It is not a replica of any specific model: specs shown in hotspots come from data.ts.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer, RoundedBox, useGLTF, MeshReflectorMaterial } from '@react-three/drei'
import { Vector3, Quaternion, Box3, type Group, type Mesh, type MeshStandardMaterial } from 'three'
import type { OrbitControls as OC } from 'three-stdlib'
import { RotateCw, ZoomIn, ZoomOut, Maximize, RotateCcw } from 'lucide-react'
import type { Bike } from './data'

type V3 = [number, number, number]
const PAINT: Record<string, string> = {
  'electronic orange': '#ff6600', orange: '#ff6600', 'electronic orange matte': '#e85d05', 'atlantic blue': '#1d4f9e', blue: '#1d4f9e',
  'gunmetal grey': '#4a4f55', 'gun metal grey': '#4a4f55', 'slate grey': '#5b6168', 'metallic grey': '#6b7077', 'dark galvano': '#3a3d42',
  black: '#141414', 'ebony black': '#101010', 'ceramic white': '#e9e9e6', 'ceramic white matte': '#dcdcd8',
  'metallic silver': '#b7bbc0', 'silver metallic': '#b7bbc0', 'silver metallic matte': '#a9adb2',
}
export const paintOf = (c: string) => PAINT[c.toLowerCase()] ?? '#ff6600'
const ORANGE = '#ff6600'

function Tube({ a, b, r = 0.018, color = ORANGE, metal = 0.6, rough = 0.35 }: { a: V3; b: V3; r?: number; color?: string; metal?: number; rough?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new Vector3(...a), vb = new Vector3(...b), d = vb.clone().sub(va)
    return { pos: va.add(vb).multiplyScalar(0.5), len: d.length(), quat: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()) }
  }, [a, b])
  return <mesh position={pos} quaternion={quat} castShadow><cylinderGeometry args={[r, r, len, 14]} /><meshStandardMaterial color={color} metalness={metal} roughness={rough} /></mesh>
}

function Wheel({ x, rim }: { x: number; rim: string }) {
  return <group position={[x, 0.33, 0]}>
    <mesh castShadow><torusGeometry args={[0.285, 0.062, 20, 64]} /><meshStandardMaterial color="#0d0d0d" roughness={0.9} /></mesh>
    <mesh><torusGeometry args={[0.225, 0.018, 12, 64]} /><meshStandardMaterial color={rim} metalness={0.5} roughness={0.3} /></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[0, 0, 0]}>
      <boxGeometry args={[0.03, 0.44, 0.02]} /><meshStandardMaterial color={rim} metalness={0.5} roughness={0.3} /></mesh>)}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.16, 20]} /><meshStandardMaterial color="#888" metalness={1} roughness={0.25} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.075]}><cylinderGeometry args={[x > 0 ? 0.16 : 0.12, x > 0 ? 0.16 : 0.12, 0.008, 48]} /><meshStandardMaterial color="#c9c9c9" metalness={1} roughness={0.2} /></mesh>
    <mesh position={x > 0 ? [-0.11, 0.1, 0.09] : [0.08, -0.08, 0.09]}><boxGeometry args={[0.09, 0.06, 0.04]} /><meshStandardMaterial color={ORANGE} metalness={0.4} roughness={0.4} /></mesh>
  </group>
}

export function Bike3D({ paint }: { paint: string }) {
  const g = useRef<Group>(null)
  const body = <meshPhysicalMaterial color={paint} metalness={0.35} roughness={0.28} clearcoat={1} clearcoatRoughness={0.12} />
  const dark = <meshStandardMaterial color="#1a1a1a" metalness={0.6} roughness={0.45} />
  // Trellis frame segments (both sides)
  const frame: [V3, V3][] = []
  for (const z of [0.11, -0.11]) frame.push(
    [[0.5, 0.92, z * 0.6], [0.05, 0.82, z]], [[0.5, 0.92, z * 0.6], [0.12, 0.58, z]], [[0.05, 0.82, z], [0.12, 0.58, z]],
    [[0.05, 0.82, z], [-0.3, 0.78, z]], [[0.12, 0.58, z], [-0.3, 0.78, z]], [[-0.3, 0.78, z], [-0.62, 0.86, z * 0.7]], [[-0.18, 0.52, z], [-0.3, 0.78, z]])
  return <group ref={g} position={[0, 0, 0]}>
    <Wheel x={-0.7} rim={paint === '#ff6600' ? '#222' : ORANGE} /><Wheel x={0.72} rim={paint === '#ff6600' ? '#222' : ORANGE} />
    {frame.map(([a, b], i) => <Tube key={i} a={a} b={b} />)}
    {/* forks */}
    {[0.1, -0.1].map(z => <group key={z}><Tube a={[0.72, 0.33, z]} b={[0.6, 0.7, z]} r={0.03} color="#d4a017" metal={0.8} rough={0.2} /><Tube a={[0.6, 0.7, z]} b={[0.5, 1.0, z]} r={0.022} color="#cfcfcf" metal={1} rough={0.15} /></group>)}
    <mesh position={[0.52, 0.95, 0]}><boxGeometry args={[0.06, 0.04, 0.26]} />{dark}</mesh>
    <Tube a={[0.46, 1.05, -0.38]} b={[0.46, 1.05, 0.38]} r={0.014} color="#222" />
    {[0.39, -0.39].map(z => <mesh key={z} position={[0.46, 1.05, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.12, 12]} /><meshStandardMaterial color="#111" roughness={0.9} /></mesh>)}
    {/* headlight + dash */}
    <group position={[0.66, 0.88, 0]} rotation={[0, 0, -0.35]}>
      <RoundedBox args={[0.08, 0.2, 0.2]} radius={0.03} castShadow>{dark}</RoundedBox>
      <mesh position={[0.045, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.14, 0.12]} /><meshStandardMaterial color="#cfe8ff" emissive="#bfe0ff" emissiveIntensity={2.2} /></mesh>
    </group>
    <mesh position={[0.5, 1.1, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.02, 0.1, 0.13]} /><meshStandardMaterial color="#050505" emissive="#ff6600" emissiveIntensity={0.25} /></mesh>
    {/* tank + shrouds */}
    <RoundedBox args={[0.5, 0.24, 0.34]} radius={0.08} position={[0.2, 0.9, 0]} rotation={[0, 0, -0.12]} castShadow>{body}</RoundedBox>
    {[0.19, -0.19].map(z => <mesh key={z} position={[0.34, 0.76, z]} rotation={[0, 0, -0.55]} castShadow><boxGeometry args={[0.32, 0.14, 0.03]} />{body}</mesh>)}
    {/* seat + tail */}
    <RoundedBox args={[0.5, 0.07, 0.26]} radius={0.03} position={[-0.25, 0.86, 0]} rotation={[0, 0, 0.06]} castShadow><meshStandardMaterial color="#121212" roughness={0.85} /></RoundedBox>
    <mesh position={[-0.66, 0.94, 0]} rotation={[0, 0, 0.2]} castShadow><boxGeometry args={[0.34, 0.07, 0.16]} />{body}</mesh>
    <mesh position={[-0.83, 0.98, 0]}><boxGeometry args={[0.02, 0.03, 0.12]} /><meshStandardMaterial color="#300" emissive="#ff1a1a" emissiveIntensity={2} /></mesh>
    {/* engine */}
    <RoundedBox args={[0.42, 0.3, 0.28]} radius={0.04} position={[0.05, 0.47, 0]} castShadow><meshStandardMaterial color="#2b2b2b" metalness={0.8} roughness={0.35} /></RoundedBox>
    <RoundedBox args={[0.2, 0.26, 0.24]} radius={0.03} position={[0.16, 0.66, 0]} rotation={[0, 0, -0.25]} castShadow><meshStandardMaterial color="#3a3a3a" metalness={0.85} roughness={0.3} /></RoundedBox>
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0.21, 0.6 + i * 0.04, 0]} rotation={[0, 0, -0.25]}><boxGeometry args={[0.13, 0.008, 0.26]} /><meshStandardMaterial color="#555" metalness={1} roughness={0.3} /></mesh>)}
    <mesh position={[0.08, 0.46, 0.145]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.02, 32]} /><meshStandardMaterial color={ORANGE} metalness={0.5} roughness={0.35} /></mesh>
    <mesh position={[0.37, 0.6, 0]}><boxGeometry args={[0.03, 0.26, 0.3]} /><meshStandardMaterial color="#111" metalness={0.4} roughness={0.6} /></mesh>
    {/* swingarm, shock, exhaust */}
    {[0.12, -0.12].map(z => <Tube key={z} a={[-0.12, 0.44, z]} b={[-0.7, 0.33, z]} r={0.024} color="#bdbdbd" metal={1} rough={0.25} />)}
    <Tube a={[-0.2, 0.45, 0]} b={[-0.12, 0.76, 0]} r={0.03} color={ORANGE} />
    <Tube a={[0.0, 0.32, 0.06]} b={[-0.3, 0.3, 0.12]} r={0.05} color="#2a2a2a" metal={0.9} rough={0.3} />
    <mesh position={[-0.38, 0.3, 0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.06, 0.18, 24]} /><meshStandardMaterial color="#3d3d3d" metalness={1} roughness={0.2} /></mesh>
    <Tube a={[0.02, 0.62, 0.16]} b={[0.0, 0.32, 0.06]} r={0.022} color="#777" metal={1} rough={0.25} />
    {/* drivetrain */}
    <mesh position={[-0.12, 0.42, 0.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.02, 16]} /><meshStandardMaterial color="#888" metalness={1} roughness={0.3} /></mesh>
    <mesh position={[-0.7, 0.33, 0.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.012, 32]} /><meshStandardMaterial color={ORANGE} metalness={0.6} roughness={0.3} /></mesh>
    <Tube a={[-0.12, 0.465, 0.15]} b={[-0.7, 0.44, 0.15]} r={0.008} color="#2a2a2a" metal={0.9} />
    <Tube a={[-0.12, 0.375, 0.15]} b={[-0.7, 0.22, 0.15]} r={0.008} color="#2a2a2a" metal={0.9} />
    {/* pegs, mirrors, fender, belly pan, plate */}
    {[1, -1].map(k => <group key={k}>
      <Tube a={[-0.1, 0.4, 0.13 * k]} b={[-0.1, 0.4, 0.25 * k]} r={0.014} color="#999" metal={1} rough={0.3} />
      <Tube a={[-0.36, 0.52, 0.13 * k]} b={[-0.36, 0.5, 0.23 * k]} r={0.011} color="#999" metal={1} rough={0.3} />
      <Tube a={[0.46, 1.05, 0.3 * k]} b={[0.4, 1.22, 0.36 * k]} r={0.008} color="#111" />
      <RoundedBox args={[0.03, 0.06, 0.12]} radius={0.012} position={[0.4, 1.24, 0.38 * k]}><meshStandardMaterial color="#111" metalness={0.5} roughness={0.3} /></RoundedBox>
      <mesh position={[0.28, 0.73, 0.205 * k]} rotation={[0, 0, -0.55]}><planeGeometry args={[0.24, 0.03]} /><meshStandardMaterial color={paint === '#ff6600' ? '#111' : ORANGE} side={2} /></mesh>
    </group>)}
    <mesh position={[0.72, 0.33, 0]} rotation={[0, 0, 0.35]} scale={[1, 1, 3]}><torusGeometry args={[0.37, 0.025, 8, 24, Math.PI * 0.42]} />{body}</mesh>
    <mesh position={[0.06, 0.27, 0]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.42, 0.05, 0.24]} /><meshStandardMaterial color="#151515" metalness={0.3} roughness={0.6} /></mesh>
    <RoundedBox args={[0.36, 0.015, 0.22]} radius={0.006} position={[0.2, 1.025, 0]} rotation={[0, 0, -0.12]}><meshStandardMaterial color="#0e0e0e" roughness={0.9} /></RoundedBox>
    <Tube a={[-0.8, 0.93, 0]} b={[-0.95, 0.72, 0]} r={0.012} color="#111" />
    <mesh position={[-0.96, 0.68, 0]} rotation={[0, 0, 0.25]}><boxGeometry args={[0.01, 0.1, 0.17]} /><meshStandardMaterial color="#ddd" roughness={0.6} /></mesh>
    {/* rear hugger */}
    <mesh position={[-0.62, 0.62, 0]} rotation={[0, 0, 0.6]}><boxGeometry args={[0.22, 0.02, 0.14]} />{body}</mesh>
  </group>
}

// Real model slots: public/models/<slug>/motorcycle.glb (see src/modelManifest.ts). Missing file -> procedural bike.
const modelUrl = (slug: string) => import.meta.env.BASE_URL + `models/${slug}/motorcycle.glb`
const checks = new Map<string, Promise<boolean>>()
function useRealModel(slug?: string) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    setOk(false); if (!slug) return
    if (!checks.has(slug)) checks.set(slug, fetch(modelUrl(slug), { method: 'HEAD' }).then(r => r.ok && !(r.headers.get('content-type') ?? '').includes('html')).catch(() => false))
    let live = true; checks.get(slug)!.then(v => live && setOk(v)); return () => { live = false }
  }, [slug])
  return ok
}
function RealBike({ url, paint, fit = true }: { url: string; paint: string; fit?: boolean }) {
  const { scene } = useGLTF(url)
  const obj = useMemo(() => {
    const o = scene.clone(true)
    o.traverse(m => { const mm = m as Mesh; if (mm.isMesh) { mm.material = (mm.material as MeshStandardMaterial).clone(); m.castShadow = true; m.receiveShadow = true } })
    if (!fit) return o // the default model is authored in the site's own coordinates
    const size = new Box3().setFromObject(o).getSize(new Vector3())
    if (size.z > size.x) o.rotation.y = Math.PI / 2
    o.scale.setScalar(1.95 / Math.max(size.x, size.z)); o.updateMatrixWorld(true)
    const b = new Box3().setFromObject(o), c = b.getCenter(new Vector3())
    o.position.set(-c.x, -b.min.y, -c.z)
    o.traverse(m => { if ((m as Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } })
    return o
  }, [scene])
  useEffect(() => { obj.traverse(m => { const mat = (m as Mesh).material as MeshStandardMaterial | undefined
    if (mat?.color && /paint|body|tank|fairing|plastic|colou?r/i.test(mat.name)) mat.color.set(paint) }) }, [obj, paint])
  return <primitive object={obj} />
}
export function BikeStage({ paint, slug, reflect = false }: { paint: string; slug?: string; reflect?: boolean }) {
  const real = useRealModel(slug), base = useRealModel('default') // per-bike licensed model > shared Blender model > procedural
  const bike = real && slug ? <RealBike url={modelUrl(slug)} paint={paint} /> : base ? <RealBike url={modelUrl('default')} paint={paint} fit={false} /> : null
  return <group position={[0, -0.62, 0]}>
    {bike ? <Suspense fallback={<Bike3D paint={paint} />}>{bike}</Suspense> : <Bike3D paint={paint} />}
    <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[3, 64]} />
      {reflect ? <MeshReflectorMaterial resolution={512} blur={[300, 80]} mixBlur={1} mixStrength={6} roughness={0.85} depthScale={1} color="#151515" metalness={0.4} mirror={0.6} />
        : <meshStandardMaterial color="#111" roughness={0.6} metalness={0.2} />}</mesh>
    <ContactShadows position={[0, 0.005, 0]} scale={4} blur={2.2} opacity={0.7} far={1.5} />
  </group>
}
export type Preset = 'cinema' | 'showroom' | 'arena'
export const PRESETS: Record<Preset, { label: string; bg: string; amb: number; key: number; rim: number; rimColor: string; top: number; reflect: boolean }> = {
  cinema: { label: 'Dark cinema', bg: '#050505', amb: 0.08, key: 70, rim: 40, rimColor: '#ff5a00', top: 2, reflect: false },
  showroom: { label: 'Showroom', bg: '#1b1b1d', amb: 0.45, key: 45, rim: 12, rimColor: '#ffd2b0', top: 4, reflect: true },
  arena: { label: 'Racing arena', bg: '#140703', amb: 0.12, key: 55, rim: 80, rimColor: '#ff4400', top: 1.5, reflect: true },
}
export function StudioLights({ preset = 'cinema' }: { preset?: Preset }) {
  const p = PRESETS[preset]
  return <>
    <ambientLight intensity={p.amb} />
    <spotLight position={[2, 5, 3]} angle={0.5} penumbra={0.8} intensity={p.key} castShadow shadow-mapSize={[1024, 1024]} />
    <spotLight position={[-3, 2, -2]} angle={0.6} penumbra={1} intensity={p.rim} color={p.rimColor} />
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={p.top} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 2, 1]} />
      <Lightformer form="rect" intensity={1.5} position={[4, 1, 2]} rotation-y={-Math.PI / 2} scale={[4, 1, 1]} />
      <Lightformer form="rect" intensity={1.2} color={p.rimColor} position={[-4, 1, -1]} rotation-y={Math.PI / 2} scale={[4, 0.5, 1]} />
    </Environment>
  </>
}

const VIEWS: Record<string, V3> = { Side: [0, 0.6, 3.6], 'Front ¾': [2.6, 1.1, 2.4], 'Rear ¾': [-2.6, 1.2, 2.2], Top: [0.01, 3.8, 0.7] }
const HOME_T = new Vector3(0, -0.05, 0)
function CameraRig({ goal, aim, controls }: { goal: React.RefObject<Vector3 | null>; aim: React.RefObject<Vector3 | null>; controls: React.RefObject<OC | null> }) {
  const { camera } = useThree()
  useFrame(() => {
    const c = controls.current
    if (aim.current && c) { c.target.lerp(aim.current, 0.08); if (c.target.distanceTo(aim.current) < 0.005) aim.current = null }
    if (goal.current) { camera.position.lerp(goal.current, 0.08); if (camera.position.distanceTo(goal.current) < 0.02) goal.current = null }
    if (goal.current || aim.current) c?.update()
  })
  return null
}

// Projects hotspot world positions to screen space every frame (positions are relative to the bike group at y -0.62).
function Projector({ dots }: { dots: React.RefObject<(HTMLButtonElement | null)[]> }) {
  const { camera, size } = useThree(); const v = useMemo(() => new Vector3(), [])
  useFrame(() => SPOTS.forEach((s, i) => {
    const el = dots.current[i]; if (!el) return
    v.set(s.pos[0], s.pos[1] - 0.62, s.pos[2]).project(camera)
    el.style.transform = `translate(${(v.x + 1) / 2 * size.width - 11}px, ${(1 - v.y) / 2 * size.height - 11}px)`
    el.style.visibility = v.z < 1 ? 'visible' : 'hidden'
  }))
  return null
}

type Spot = { id: string; pos: V3; title: string; text: (b: Bike) => string }
const SPOTS: Spot[] = [
  { id: 'engine', pos: [0.05, 0.5, 0.2], title: 'Engine', text: b => `${b.cc} · ${b.power} · ${b.torque}` },
  { id: 'susp', pos: [0.64, 0.62, 0.14], title: 'Suspension', text: b => b.suspension },
  { id: 'brakes', pos: [0.72, 0.33, 0.16], title: 'Brakes', text: b => b.brakes },
  { id: 'tech', pos: [0.5, 1.12, 0.1], title: 'Electronics', text: b => b.electronics.join(' · ') },
  { id: 'tank', pos: [0.2, 1.04, 0.14], title: 'Fuel & weight', text: b => `Tank ${b.tank ?? 'not published'} · Weight ${b.weight ?? 'not published'}` },
  { id: 'rear', pos: [-0.16, 0.62, 0.08], title: 'Rear suspension', text: b => b.suspension },
  { id: 'seat', pos: [-0.25, 0.92, 0.12], title: 'Ergonomics', text: b => `Seat height ${b.seat ?? 'not published'}` },
]

export default function Showroom3D({ bike }: { bike: Bike }) {
  const [colour, setColour] = useState(bike.colours[0]), [view, setView] = useState('Front ¾'), [spin, setSpin] = useState(false), [open, setOpen] = useState<string | null>(null)
  const goal = useRef<Vector3 | null>(null), aim = useRef<Vector3 | null>(null), [z, setZ] = useState(0), [preset, setPreset] = useState<Preset>('cinema'), box = useRef<HTMLDivElement>(null)
  const pickView = (v: string) => { setView(v); goal.current = new Vector3(...VIEWS[v]); aim.current = HOME_T.clone() }
  const reset = () => { pickView('Front ¾'); setOpen(null); setSpin(false); setColour(bike.colours[0]) }
  const focus = (s: Spot) => { // fly the camera to the part, or back out when closing
    if (open === s.id) { setOpen(null); pickView(view); return }
    setOpen(s.id); setSpin(false); setView('')
    const t = new Vector3(s.pos[0], s.pos[1] - 0.62, s.pos[2]); aim.current = t
    goal.current = t.clone().add(new Vector3(s.pos[0] > 0 ? 0.9 : -0.9, 0.35, 1.3))
  }
  const full = () => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.()
  const controls = useRef<OC | null>(null), dots = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => { setColour(bike.colours[0]); setOpen(null) }, [bike.slug])
  const zoom = (f: number) => { const c = controls.current; if (!c) return; goal.current = null; const cam = c.object; cam.position.sub(c.target).multiplyScalar(f).add(c.target); c.update(); setZ(Math.round(cam.position.distanceTo(c.target) * 100) / 100) }
  const spot = SPOTS.find(s => s.id === open)
  return <div className="s3d" ref={box} style={{ background: PRESETS[preset].bg }}>
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: VIEWS['Front ¾'], fov: 35 }} gl={{ antialias: true }}>
      <color attach="background" args={[PRESETS[preset].bg]} /><fog attach="fog" args={[PRESETS[preset].bg, 6, 12]} />
      <StudioLights preset={preset} />
      <BikeStage paint={paintOf(colour)} slug={bike.slug} reflect={PRESETS[preset].reflect} />
      <OrbitControls ref={controls} makeDefault enablePan={false} enableDamping minDistance={1.8} maxDistance={5.5} maxPolarAngle={Math.PI / 2 - 0.05} target={[0, -0.05, 0]} autoRotate={spin} autoRotateSpeed={1.2} />
      <CameraRig goal={goal} aim={aim} controls={controls} />
      <Projector dots={dots} />
    </Canvas>
    <div className="s3d-ui">
      <div className="views" role="group" aria-label="Camera view">{Object.keys(VIEWS).map(v => <button key={v} className={v === view ? 'on' : ''} onClick={() => pickView(v)}>{v}</button>)}</div>
      <div className="tools" data-distance={z || undefined}>
        <button aria-label="Zoom in" onClick={() => zoom(0.85)}><ZoomIn size={18} /></button>
        <button aria-label="Zoom out" onClick={() => zoom(1.18)}><ZoomOut size={18} /></button>
        <button aria-label="Auto-rotate" aria-pressed={spin} className={spin ? 'on' : ''} onClick={() => setSpin(!spin)}><RotateCw size={18} /></button>
        <button aria-label="Reset view" onClick={reset}><RotateCcw size={18} /></button>
        <button aria-label="Full screen" onClick={full}><Maximize size={18} /></button>
      </div>
      <div className="presets" role="group" aria-label="Lighting">{(Object.keys(PRESETS) as Preset[]).map(k => <button key={k} className={k === preset ? 'on' : ''} aria-pressed={k === preset} onClick={() => setPreset(k)}>{PRESETS[k].label}</button>)}</div>
      <div className="swatches" role="group" aria-label="Colour">{bike.colours.map(c => <button key={c} title={c} aria-label={c} aria-pressed={c === colour} className={c === colour ? 'on' : ''} style={{ background: paintOf(c) }} onClick={() => setColour(c)} />)}<span>{colour}</span></div>
      {SPOTS.map((s, i) => <button key={s.id} ref={el => { dots.current[i] = el }} className={'hs' + (open === s.id ? ' on' : '')} aria-label={s.title + ' details'} aria-expanded={open === s.id} onClick={() => focus(s)} />)}
      {spot && <div className="hs-card" role="status"><b>{spot.title}</b><p>{spot.text(bike)}</p><button className="back" onClick={() => focus(spot)}>Back to showroom</button></div>}
      <p className="s3d-note">Stylised 3D study, not an exact model. Drag to rotate · tap the dots for specs</p>
    </div>
  </div>
}
