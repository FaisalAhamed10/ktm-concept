// Pinned, scroll-scrubbed 3D tour: scrolling moves the camera between chapters around the bike.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Vector3, type PerspectiveCamera } from 'three'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Link } from 'react-router-dom'
import { BikeStage, StudioLights } from './Showroom3D'
import { BIKES } from './data'

const duke = BIKES.find(b => b.slug === '390-duke')!
type V3 = [number, number, number]
const CH: { pos: V3; look: V3; eyebrow: string; title: string; text: string }[] = [
  { pos: [1.35, 0.32, 0.3], look: [0.66, 0.24, 0], eyebrow: '01 · Front reveal', title: 'Ready to race', text: 'The 2026 390 Duke. Scroll to reveal the machine.' },
  { pos: [0, 0.15, 3.7], look: [0, -0.05, 0], eyebrow: '02 · Side profile', title: 'KTM 390 Duke', text: `${duke.cc} · ${duke.power.split(' @')[0]} · ${duke.torque.split(' @')[0]}` },
  { pos: [0.9, 0.05, 1.7], look: [0.05, -0.15, 0], eyebrow: '03 · Engine', title: duke.cc, text: `${duke.power} · ${duke.torque} · ${duke.gearbox}` },
  { pos: [2.1, 0.45, 1.3], look: [0.62, 0.0, 0], eyebrow: '04 · Front suspension', title: 'WP APEX', text: `${duke.suspension} · ${duke.brakes}` },
  { pos: [-2.0, 0.25, 1.5], look: [-0.5, -0.25, 0], eyebrow: '05 · Rear section', title: 'Built to grip', text: 'WP APEX monoshock, 240 mm rear disc and an underslung exhaust.' },
  { pos: [0.05, 3.7, 0.45], look: [0, -0.2, 0], eyebrow: '06 · Top view', title: 'Compact. Aggressive.', text: `Tank ${duke.tank} · seat height ${duke.seat}` },
  { pos: [2.8, 1.0, 2.6], look: [0, -0.05, 0], eyebrow: '07 · The machine', title: 'Your move', text: duke.electronics.join(' · ') },
]

function Rig({ p }: { p: React.RefObject<number> }) {
  const { camera, size } = useThree()
  const v = useMemo(() => ({ pos: new Vector3(...CH[0].pos), look: new Vector3(...CH[0].look), tp: new Vector3(), tl: new Vector3(), b: new Vector3() }), [])
  useEffect(() => { // wide screens: frame the bike right of the chapter text
    const cam = camera as PerspectiveCamera
    if (size.width / size.height > 1.2) cam.setViewOffset(size.width, size.height, -size.width * 0.14, 0, size.width, size.height); else cam.clearViewOffset()
  }, [camera, size])
  useFrame(() => {
    const x = p.current * (CH.length - 1), i = Math.min(Math.floor(x), CH.length - 2); let t = x - i; t = t * t * (3 - 2 * t)
    v.tp.fromArray(CH[i].pos).lerp(v.b.fromArray(CH[i + 1].pos), t)
    v.tl.fromArray(CH[i].look).lerp(v.b.fromArray(CH[i + 1].look), t)
    const aspect = size.width / size.height
    if (aspect < 1.2) v.tp.sub(v.tl).multiplyScalar(Math.min(2.2, Math.pow(1.2 / aspect, 0.8))).add(v.tl) // pull back on tall screens
    v.pos.lerp(v.tp, 0.12); v.look.lerp(v.tl, 0.12)
    camera.position.copy(v.pos); camera.lookAt(v.look)
  })
  return null
}

export default function ScrollStory() {
  const root = useRef<HTMLElement>(null), p = useRef(0), [i, setI] = useState(0)
  useLayoutEffect(() => { // layout effect so the pin is reverted before React removes the DOM
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const st = ScrollTrigger.create({
      trigger: root.current, start: 'top top', end: () => '+=' + innerHeight * CH.length, pin: true, scrub: true,
      onUpdate: s => { p.current = s.progress; setI(Math.min(CH.length - 1, Math.round(s.progress * (CH.length - 1)))) },
    })
    ScrollTrigger.refresh()
    return () => st.kill()
  }, [])
  return <section ref={root} className="story" aria-label="3D tour of the 390 Duke">
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: CH[0].pos, fov: 35 }}>
      <color attach="background" args={['#080808']} /><fog attach="fog" args={['#080808', 5, 11]} />
      <StudioLights /><BikeStage paint="#4a4f55" slug="390-duke" /><Rig p={p} />
    </Canvas>
    <div className="story-copy">{CH.map((c, n) => <div key={n} className={'chap' + (n === i ? ' on' : '')} aria-hidden={n !== i}>
      <p className="eyebrow">{c.eyebrow}</p><h2>{c.title}</h2><p>{c.text}</p>
      {n === CH.length - 1 && <div className="row"><Link className="btn sm" to="/motorcycles/390-duke" tabIndex={n === i ? 0 : -1}>Explore the motorcycle</Link><Link className="btn sm ghost" to="/test-ride?model=390-duke" tabIndex={n === i ? 0 : -1}>Book your test ride</Link></div>}
    </div>)}</div>
    <ol className="story-dots" aria-hidden>{CH.map((_, n) => <li key={n} className={n <= i ? 'on' : ''} />)}</ol>
    <p className="story-note">Stylised 3D study · figures from ktm.com/en-in</p>
  </section>
}
