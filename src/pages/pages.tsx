import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react'
import { useInView } from 'react-intersection-observer'
import { Link, useParams, useLocation } from 'react-router-dom'
import { ArrowRight, Gauge, Cog, Zap, ExternalLink } from 'lucide-react'
import { BIKES, CATS, IMG, STORIES, inr, type Cat, type Bike } from '../data'

const Showroom3D = lazy(() => import('../Showroom3D'))
const ScrollStory = lazy(() => import('../ScrollStory'))
function Story3D() {
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: '800px' })
  const ph = <section className="story"><img className="sr-img" src={IMG.engine} alt="KTM 390 Duke engine" /></section>
  return <div ref={ref}>{inView && hasGL() ? <Suspense fallback={ph}><ScrollStory /></Suspense> : ph}</div>
}
let glOk: boolean | undefined // checked once; the probe context is released so it doesn't count against the browser's WebGL limit
const hasGL = () => {
  if (glOk === undefined) { try { const gl = document.createElement('canvas').getContext('webgl2'); glOk = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext() } catch { glOk = false } }
  return glOk
}
function Stage({ b }: { b: Bike }) {
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: '400px' })
  const photo = <img src={b.img} alt={b.name} className="sr-img" />
  return <div ref={ref} className="stage">{inView && hasGL() ? <Suspense fallback={photo}><Showroom3D bike={b} /></Suspense> : photo}</div>
}

const Card = ({ b }: { b: Bike }) => <Link to={'/motorcycles/' + b.slug} className="card reveal">
  <div className="ci"><img src={b.img} alt={b.name} loading="lazy" /></div>
  <h3>{b.name}</h3><p className="muted">{b.cc} · {b.power.split(' @')[0]}</p>
  <span className="price">{b.price ? 'Ex-showroom Delhi ' + inr(b.price) : 'Price at your dealer'}</span>
</Link>

export function Home() {
  const [spot, setSpot] = useState(0); const s = BIKES[[1, 5, 10, 12][spot]]
  return <>
    <section className="hero">
      <img className="hero-img par" data-critical src={IMG.dukeWall} alt="Orange KTM motorcycle against a graffiti wall" />
      <div className="hero-copy"><p className="eyebrow">2026 lineup</p>
        <h1><span>Ready to race.</span><span>Engineered to defy.</span><span className="o">Built to dominate.</span></h1>
        <div className="row"><Link className="btn" to="/motorcycles">Explore motorcycles <ArrowRight size={18} /></Link><Link className="btn ghost" to="/test-ride">Book a test ride</Link></div>
      </div><div className="scroll-ind" aria-hidden>SCROLL</div>
    </section>
    {(Object.keys(CATS) as Cat[]).map((c, i) => <section key={c} className={'cat' + (i % 2 ? ' flip' : '')}>
      <div className="cat-img"><img className="par" src={CATS[c].img} alt={CATS[c].title + ' motorcycle'} loading="lazy" /></div>
      <div className="cat-copy reveal"><span className="num">0{i + 1}</span><h2>{CATS[c].title}</h2><p>{CATS[c].line}</p>
        <Link className="btn ghost" to={'/motorcycles/' + c}>Discover models <ArrowRight size={18} /></Link></div>
    </section>)}
    <Story3D />
    <section className="wrap"><h2 className="reveal">Featured machines</h2><div className="grid">{BIKES.slice(0, 8).map(b => <Card key={b.slug} b={b} />)}</div></section>
    <section className="showroom">
      <Stage b={s} />
      <div className="sr-panel"><p className="eyebrow">Showroom</p><h2>{s.name}</h2>
        <div className="stats"><div><Gauge /><b>{s.power.split(' @')[0]}</b><small>Power</small></div><div><Cog /><b>{s.torque.split(' @')[0]}</b><small>Torque</small></div><div><Zap /><b>{s.cc}</b><small>Engine</small></div></div>
        <div className="tabs">{['390 Duke', 'RC 390', '250 Adv', '390 Enduro R'].map((t, i) => <button key={t} className={i === spot ? 'on' : ''} onClick={() => setSpot(i)}>{t}</button>)}</div>
        <Link className="btn sm" to={'/motorcycles/' + s.slug}>Full specs</Link></div>
    </section>
    <section className="wrap"><h2 className="reveal">Stories</h2><div className="grid three">{STORIES.map(st => <Link key={st.slug} to={'/news/' + st.slug} className="card reveal"><div className="ci"><img src={st.img} alt="" loading="lazy" /></div><h3>{st.title}</h3></Link>)}</div></section>
    <Newsletter />
  </>
}

function Newsletter() {
  const [e, setE] = useState(''), [c, setC] = useState(false), [msg, setMsg] = useState('')
  return <section className="news-l"><h2>Stay in the race</h2>
    <form onSubmit={ev => { ev.preventDefault(); setMsg(!/^\S+@\S+\.\S+$/.test(e) ? 'Enter a valid email.' : !c ? 'Please accept the privacy note.' : 'Demo only: nothing was sent, this concept has no backend.') }}>
      <input aria-label="Email" placeholder="you@email.com" value={e} onChange={x => setE(x.target.value)} /><button className="btn">Subscribe</button>
      <label className="chk"><input type="checkbox" checked={c} onChange={x => setC(x.target.checked)} /> I agree to the privacy policy</label>
    </form><p role="status" className="o">{msg}</p></section>
}

export function Listing() {
  const { cat } = useParams(); const bike = BIKES.find(b => b.slug === cat)
  if (bike) return <Detail b={bike} />
  const c = cat as Cat | undefined; const list = c ? BIKES.filter(b => b.cat === c) : BIKES
  document.title = (c ? CATS[c]?.title : 'All motorcycles') + ' — KTM concept'
  return <>
    <section className="phero"><img className="par" src={c ? CATS[c]?.img : IMG.track} alt="" /><div><p className="eyebrow">Motorcycles</p><h1>{c ? CATS[c]?.title ?? 'Not found' : 'The lineup'}</h1></div></section>
    <section className="wrap"><div className="filters">{['', ...Object.keys(CATS)].map(k => <Link key={k} className={(k || undefined) === c ? 'on' : ''} to={'/motorcycles' + (k ? '/' + k : '')}>{k ? CATS[k as Cat].title : 'All'}</Link>)}</div>
      <div className="grid">{list.map(b => <Card key={b.slug} b={b} />)}</div></section>
  </>
}

function Detail({ b }: { b: Bike }) {
  document.title = b.name + ' — KTM concept'
  const rows: [string, string | null][] = [['Engine', b.cc], ['Max power', b.power], ['Max torque', b.torque], ['Transmission', b.gearbox], ['Weight', b.weight], ['Fuel tank', b.tank], ['Seat height', b.seat], ['Suspension', b.suspension], ['Brakes', b.brakes]]
  return <>
    <section className="phero tall"><img className="par" src={b.img} alt={b.name} /><div><p className="eyebrow">{CATS[b.cat].title}</p><h1>{b.name}</h1><p className="lead">{b.tagline}</p><p className="muted small">Representative photo. It may show a different model or year.</p>
      <div className="row"><Link className="btn" to={'/test-ride?model=' + b.slug}>Book a test ride</Link><Link className="btn ghost" to={'/finance?model=' + b.slug}>Calculate EMI</Link></div></div></section>
    <nav className="crumbs wrap" aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to={'/motorcycles/' + b.cat}>{CATS[b.cat].title}</Link> / {b.name}</nav>
    <section className="wrap split">
      <div className="reveal"><h2>Technical data</h2><dl className="spec">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? 'Not published'}</dd></div>)}</dl></div>
      <div className="reveal"><h2>Electronics</h2><ul className="chips">{b.electronics.map(e => <li key={e}>{e}</li>)}</ul>
        <h2>Colours</h2><ul className="chips">{b.colours.map(e => <li key={e}>{e}</li>)}</ul>
        <h2>Price</h2><p className="big">{b.price ? inr(b.price) : 'Ask your dealer'}</p><p className="muted small">{b.price ? 'Ex-showroom Delhi as published by KTM India.' : 'KTM India does not publish a model-specific price we could verify.'}</p></div>
    </section>
    <section className="wrap"><h2>Related</h2><div className="grid three">{BIKES.filter(x => x.cat === b.cat && x.slug !== b.slug).slice(0, 3).map(x => <Card key={x.slug} b={x} />)}</div></section>
  </>
}

export function TestRide() {
  document.title = "Book a test ride — KTM concept"
  const q = new URLSearchParams(useLocation().search)
  const [f, setF] = useState({ name: '', phone: '', email: '', city: '', model: q.get('model') ?? '', date: '', time: '', ok: false })
  const [err, setErr] = useState<Record<string, string>>({}), [sent, setSent] = useState(false)
  const set = (k: string, v: string | boolean) => setF({ ...f, [k]: v })
  const submit = (e: FormEvent) => { e.preventDefault(); const x: Record<string, string> = {}
    if (f.name.trim().length < 2) x.name = 'Enter your full name'
    if (!/^[6-9]\d{9}$/.test(f.phone)) x.phone = 'Enter a 10-digit Indian mobile number'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter a valid email'
    if (!f.city) x.city = 'Enter your city'; if (!f.model) x.model = 'Choose a model'
    if (!f.date || new Date(f.date) < new Date(new Date().toDateString())) x.date = 'Choose a future date'
    if (!f.time) x.time = 'Choose a time'; if (!f.ok) x.ok = 'Consent is required'
    setErr(x); setSent(!Object.keys(x).length) }
  const F = (k: string, label: string, type = 'text') => <label>{label}<input type={type} value={(f as any)[k]} onChange={e => set(k, e.target.value)} aria-invalid={!!err[k]} />{err[k] && <em>{err[k]}</em>}</label>
  return <section className="wrap form-page"><h1>Book a test ride</h1>
    {sent ? <div className="notice">Your details are valid, but <b>no booking was made</b>: this is a frontend-only concept with no booking system. Book a real ride at <a href="https://www.ktm.com/en-in" target="_blank" rel="noreferrer">ktm.com/en-in <ExternalLink size={14} /></a>.</div> :
    <form className="form" onSubmit={submit} noValidate>
      {F('name', 'Full name')}{F('phone', 'Mobile number', 'tel')}{F('email', 'Email', 'email')}{F('city', 'City')}
      <label>Motorcycle<select value={f.model} onChange={e => set('model', e.target.value)} aria-invalid={!!err.model}><option value="">Choose…</option>{BIKES.map(b => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select>{err.model && <em>{err.model}</em>}</label>
      {F('date', 'Preferred date', 'date')}
      <label>Preferred time<select value={f.time} onChange={e => set('time', e.target.value)}><option value="">Choose…</option>{['10:00', '12:00', '14:00', '16:00', '18:00'].map(t => <option key={t}>{t}</option>)}</select>{err.time && <em>{err.time}</em>}</label>
      <label className="chk wide"><input type="checkbox" checked={f.ok} onChange={e => set('ok', e.target.checked)} /> I agree to be contacted about my test ride.{err.ok && <em>{err.ok}</em>}</label>
      <button className="btn wide">Request test ride</button></form>}
  </section>
}

export function Finance() {
  document.title = "Finance & EMI — KTM concept"
  const q = new URLSearchParams(useLocation().search); const pre = BIKES.find(b => b.slug === q.get('model'))?.price
  const [p, setP] = useState(pre ?? 300000), [d, setD] = useState(50000), [r, setR] = useState(10.5), [n, setN] = useState(36)
  const { emi, tot } = useMemo(() => { const L = Math.max(p - d, 0), m = r / 1200; const e = m ? L * m * (1 + m) ** n / ((1 + m) ** n - 1) : L / n; return { emi: e, tot: e * n } }, [p, d, r, n])
  const S = (l: string, v: number, s: (x: number) => void, min: number, max: number, st: number, fmt: (x: number) => string) =>
    <label>{l} <b>{fmt(v)}</b><input type="range" min={min} max={max} step={st} value={v} onChange={e => s(+e.target.value)} /></label>
  return <section className="wrap form-page"><h1>Finance & EMI</h1>
    <div className="split"><div className="form one">
      {S('Bike price', p, setP, 150000, 500000, 1000, inr)}{S('Down payment', d, setD, 0, p, 1000, inr)}{S('Interest rate', r, setR, 6, 20, 0.25, x => x + '%')}{S('Duration', n, setN, 6, 60, 6, x => x + ' months')}</div>
      <div className="emi"><small>Monthly EMI (estimate)</small><p className="big o">{inr(Math.round(emi))}</p>
        <dl className="spec"><div><dt>Loan amount</dt><dd>{inr(Math.max(p - d, 0))}</dd></div><div><dt>Total interest</dt><dd>{inr(Math.round(tot - Math.max(p - d, 0)))}</dd></div><div><dt>Total payable</dt><dd>{inr(Math.round(tot + d))}</dd></div></dl>
        <p className="muted small">Estimate only. Actual rates, fees and eligibility are set by the lender.</p></div></div></section>
}

export function Dealers() {
  document.title = "Find a dealer — KTM concept"
  return <section className="wrap form-page"><h1>Find a dealer</h1>
    <div className="notice">KTM India has hundreds of showrooms. To avoid listing outdated addresses, this concept does not ship dealer data. Use the official locator: <a href="https://www.ktm.com/en-in" target="_blank" rel="noreferrer">ktm.com/en-in <ExternalLink size={14} /></a>. The search UI below is ready for a verified dealer feed.</div>
    <form className="form" onSubmit={e => e.preventDefault()}><label>City or PIN code<input placeholder="e.g. Pune or 411001" /></label><button className="btn" disabled>Search (needs dealer data)</button></form></section>
}

export function News() { document.title = "News & stories — KTM concept"; return <section className="wrap"><h1>News & stories</h1><div className="grid three">{STORIES.map(s => <Link key={s.slug} to={'/news/' + s.slug} className="card"><div className="ci"><img src={s.img} alt="" loading="lazy" /></div><h3>{s.title}</h3></Link>)}</div></section> }
export function Story() {
  const s = STORIES.find(x => x.slug === useParams().slug); if (!s) return <Info />
  document.title = s.title + " — KTM concept"
  return <><section className="phero"><img src={s.img} alt="" /><div><p className="eyebrow">Story</p><h1>{s.title}</h1></div></section><article className="wrap prose"><p>{s.body}</p><Link to="/news">All stories</Link></article></>
}

const INFO: Record<string, [string, string, string]> = {
  'ktm-world': ['KTM World', 'Racing, rides, academies and gear: the culture behind the machines. Racing · KTM Cup · Academy · Orange XP · Rallies · Rentals · Trails · PowerWear.', IMG.mx],
  'ktm-racing': ['KTM Racing', 'From MotoGP to the Dakar, racing shapes every KTM. Follow official results on ktm.com.', IMG.racing],
  'ktm-rides': ['KTM Rides', 'Group rides and trail days are organised through KTM India dealers. Ask your nearest showroom.', IMG.adv],
  'events': ['Events', 'No verified upcoming events are listed in this concept. The layout is ready for an events feed.', IMG.mx],
  'exchange': ['Exchange', 'Exchange valuations are done in person at dealerships. Book a test ride and ask for an exchange quote.', IMG.dukeCity],
  'contact': ['Contact', 'This is an unofficial concept. For KTM India customer care use the contact details on ktm.com/en-in.', IMG.engine],
  'privacy-policy': ['Privacy policy', 'This concept stores no personal data. Forms validate in your browser and send nothing.', IMG.engine],
  'terms-and-conditions': ['Terms', 'Design concept for portfolio use. Not affiliated with KTM AG or Bajaj Auto. Specs may change; confirm at a dealer.', IMG.engine],
}
export function Info() {
  const k = useLocation().pathname.slice(1); const [t, body, img] = INFO[k] ?? ['Page not found', 'That page does not exist.', IMG.track]
  document.title = t + ' — KTM concept'
  return <section className="phero tall"><img className="par" src={img} alt="" /><div><h1>{t}</h1><p className="lead">{body}</p><div className="row"><Link className="btn" to="/motorcycles">See motorcycles</Link></div></div></section>
}
