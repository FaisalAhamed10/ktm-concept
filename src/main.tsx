import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Menu, X } from 'lucide-react'
import './index.css'
import { Home, Listing, TestRide, Finance, Dealers, News, Story, Info } from './pages/pages'
gsap.registerPlugin(ScrollTrigger)

function Logo() { // Slot for the authorised KTM logo: drop it at public/brand/logo.svg
  const [ok, setOk] = useState(true)
  return ok ? <img className="logo" src={import.meta.env.BASE_URL + "brand/logo.svg"} alt="KTM" onError={() => setOk(false)} /> : <span className="logo-slot" aria-label="Logo placeholder">LOGO</span>
}
const NAV = [['Motorcycles', '/motorcycles'], ['Naked', '/motorcycles/naked'], ['Supersport', '/motorcycles/supersport'], ['Adventure', '/motorcycles/adventure'], ['Enduro', '/motorcycles/enduro'], ['KTM World', '/ktm-world'], ['Services', '/finance']]

function Preloader({ done }: { done: () => void }) {
  const [p, setP] = useState(0)
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const srcs = [...document.querySelectorAll<HTMLImageElement>('img[data-critical]')].map(i => i.src)
    let n = 0; const total = Math.max(srcs.length, 1)
    const tick = () => setP(Math.round((++n / total) * 100))
    srcs.forEach(s => { const im = new Image(); im.onload = im.onerror = tick; im.src = s })
    if (!srcs.length) setP(100)
    const safety = setTimeout(() => setP(100), 4000) // never stuck
    return () => clearTimeout(safety)
  }, [])
  useEffect(() => {
    if (p < 100) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    gsap.to('.preloader', { yPercent: -100, duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.3, ease: 'power4.inOut',
      onComplete: () => { document.body.style.overflow = ''; document.documentElement.classList.add('ready'); done() } })
  }, [p])
  return <div className="preloader" role="status" aria-live="polite">
    <div className="lines"><i /><i /><i /></div>
    <Logo />
    <p className="pl-text">{p < 50 ? 'PREPARING THE MACHINE' : p < 100 ? 'BUILT TO RACE' : 'READY TO RACE'}</p>
    <div className="bar"><span style={{ width: p + '%' }} /></div><b className="pct">{p}%</b>
  </div>
}

function Shell() {
  const [loading, setLoading] = useState(true), [open, setOpen] = useState(false), [solid, setSolid] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    const lenis = new Lenis(); lenis.on('scroll', ScrollTrigger.update)
    const raf = (t: number) => lenis.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0)
    const onS = () => setSolid(scrollY > 40); addEventListener('scroll', onS)
    return () => { gsap.ticker.remove(raf); lenis.destroy(); removeEventListener('scroll', onS) }
  }, [])
  useEffect(() => {
    scrollTo(0, 0); setOpen(false)
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal').forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }))
      gsap.utils.toArray<HTMLElement>('.par').forEach(el => gsap.to(el, { yPercent: 15, ease: 'none', scrollTrigger: { trigger: el.parentElement, scrub: true } }))
    })
    ScrollTrigger.refresh(); return () => ctx.revert()
  }, [loc.pathname])
  return <>
    {loading && <Preloader done={() => setLoading(false)} />}
    <header className={'nav' + (solid ? ' solid' : '')}>
      <Link to="/" aria-label="Home"><Logo /></Link>
      <nav className={open ? 'open' : ''}>{NAV.map(([l, h]) => <NavLink key={h} to={h} end>{l}</NavLink>)}<Link className="btn sm mob" to="/test-ride">Test ride</Link></nav>
      <Link className="btn sm desk" to="/test-ride">Test ride</Link>
      <button className="burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </header>
    <main><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/motorcycles" element={<Listing />} />
      <Route path="/motorcycles/:cat" element={<Listing />} />
      <Route path="/test-ride" element={<TestRide />} />
      <Route path="/finance" element={<Finance />} />
      <Route path="/find-a-dealer" element={<Dealers />} />
      <Route path="/news" element={<News />} />
      <Route path="/news/:slug" element={<Story />} />
      <Route path="*" element={<Info />} />
    </Routes></main>
    <footer className="foot">
      <div className="fgrid">
        <div><Logo /><p className="muted">Ready to race.</p></div>
        <div><h4>Bikes</h4>{NAV.slice(1, 5).map(([l, h]) => <Link key={h} to={h}>{l}</Link>)}</div>
        <div><h4>Services</h4><Link to="/test-ride">Test ride</Link><Link to="/find-a-dealer">Find a dealer</Link><Link to="/finance">Finance & EMI</Link><Link to="/exchange">Exchange</Link><Link to="/contact">Contact</Link></div>
        <div><h4>KTM World</h4><Link to="/ktm-world">KTM World</Link><Link to="/ktm-racing">Racing</Link><Link to="/ktm-rides">Rides</Link><Link to="/events">Events</Link><Link to="/news">News</Link></div>
      </div>
      <p className="muted small">Unofficial design concept, not affiliated with or endorsed by KTM AG or Bajaj Auto. Specs from ktm.com/en-in (Dec 2026), * marks third-party figures (bikewale.com). Photos: Unsplash / Pexels licence. <Link to="/privacy-policy">Privacy</Link> · <Link to="/terms-and-conditions">Terms</Link></p>
    </footer>
  </>
}
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}><Shell /></BrowserRouter></StrictMode>)
