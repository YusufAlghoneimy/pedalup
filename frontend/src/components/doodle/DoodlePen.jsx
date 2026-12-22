import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { play } from '../../sound/sound.js'
import Doodle from './Doodle.jsx'
import './DoodlePen.css'

// The pen pot on the street: pick up a pen and draw anywhere on the page. What you draw
// wobbles like everything else here: each stroke is laid down three times, a little
// differently, on three sheets that take turns. Drawings stay on their page for this visit.
// Escape or "Put it back" ends it.
const PENS = [['ink', '#1f140c'], ['red', '#a71d18'], ['mustard', '#e9ac1c'], ['green', '#4f7a35'], ['blue', '#2f6b77']]
const SHEETS = 3
const pages = new Map() // page -> its three sheets, as canvases

export default function DoodlePen() {
  const { pathname } = useLocation()
  const [on, setOn] = useState(false)
  const [pen, setPen] = useState('ink')
  const [, redraw] = useState(0)
  const any = Boolean(pages.get(pathname)?.used)
  const setAny = () => redraw((n) => n + 1)
  const holder = useRef(null)
  const drawing = useRef(null)

  // This page's sheets
  const sheets = useCallback(() => {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
    let set = pages.get(pathname)
    if (!set) {
      set = Array.from({ length: SHEETS }, () => {
        const c = document.createElement('canvas')
        c.width = w * dpr; c.height = h * dpr
        c.style.width = `${w}px`; c.style.height = `${h}px`
        c.getContext('2d').scale(dpr, dpr)
        return c
      })
      set.used = false
      pages.set(pathname, set)
    }
    return set
  }, [pathname])

  // Show the drawing that belongs to this page
  useEffect(() => {
    const set = pages.get(pathname)
    holder.current?.replaceChildren(...(set ?? []))
  }, [pathname])

  useEffect(() => {
    if (!on) return undefined
    const esc = (e) => { if (e.key === 'Escape') setOn(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [on])

  function pick() {
    play('scribble')
    holder.current.replaceChildren(...sheets())
    setOn(true)
  }
  function down(e) {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const set = sheets()
    set.used = true
    setAny()
    drawing.current = { set, pts: [[e.clientX, e.clientY]], width: 4, off: set.map(() => [0, 0]), sound: performance.now() }
    play('scribble')
    stroke(drawing.current, [e.clientX + 0.4, e.clientY + 0.4])
  }
  function move(e) {
    const d = drawing.current
    if (!d) return
    const moves = e.nativeEvent.getCoalescedEvents?.() ?? [e]
    for (const m of moves.length ? moves : [e]) stroke(d, [m.clientX, m.clientY])
    if (performance.now() - d.sound > 850) { d.sound = performance.now(); play('scribble') }
  }
  const colour = PENS.find(([name]) => name === pen)?.[1]
  function stroke(d, p) {
    const last = d.pts[d.pts.length - 1], prev = d.pts[d.pts.length - 2] ?? last
    const dist = Math.hypot(p[0] - last[0], p[1] - last[1])
    if (dist < 1.5 && d.pts.length > 1) return
    d.pts.push(p)
    // quick strokes come out thinner, like a real marker
    d.width += ((pen === 'rubber' ? 34 : Math.max(2.6, 6.4 - dist * 0.09)) - d.width) * 0.3
    d.set.forEach((c, i) => {
      const ctx = c.getContext('2d')
      const j = pen === 'rubber' ? 0 : 1.1
      const from = d.off[i], to = [(Math.random() - 0.5) * 2 * j, (Math.random() - 0.5) * 2 * j]
      ctx.globalCompositeOperation = pen === 'rubber' ? 'destination-out' : 'source-over'
      ctx.strokeStyle = colour ?? '#000'
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.lineWidth = d.width * (0.92 + i * 0.07)
      ctx.beginPath()
      ctx.moveTo((prev[0] + last[0]) / 2 + from[0], (prev[1] + last[1]) / 2 + from[1])
      ctx.quadraticCurveTo(last[0] + from[0], last[1] + from[1], (last[0] + p[0]) / 2 + to[0], (last[1] + p[1]) / 2 + to[1])
      ctx.stroke()
      d.off[i] = to
    })
  }
  const up = () => { drawing.current = null }
  function clear() {
    play('tear')
    pages.delete(pathname)
    holder.current.replaceChildren(...(on ? sheets() : []))
    setAny()
  }

  return (
    <>
      <div ref={holder} className={`pen-sheet${on ? ' is-on' : ''}`} style={{ '--pen': colour }} aria-hidden="true"
        onPointerDown={on ? down : undefined} onPointerMove={on ? move : undefined} onPointerUp={up} onPointerCancel={up} />
      {!on && (
        <button type="button" className="pen-pot" onClick={pick} data-sound="none" aria-label="Pick up a pen and draw on the page" title="Pick up a pen">
          <Doodle width={90} height={110} animate={false} draw={drawPot} />
        </button>
      )}
      {on && (
        <div className="pen-tray" role="toolbar" aria-label="Pens">
          {PENS.map(([name, c]) => (
            <button key={name} type="button" className={`pen-tray__pen${pen === name ? ' is-picked' : ''}`} aria-pressed={pen === name} aria-label={`${name} pen`} onClick={() => setPen(name)}>
              <svg viewBox="0 0 30 90" aria-hidden="true"><path d="M5 88 L5 32 L12 12 L18 12 L25 32 L25 88 Z" fill="var(--color-surface-2)" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" /><path d="M12 13 L15 2 L18 13 Z" fill={c} stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" /><path d="M5 48 h20 v18 h-20 z" fill={c} stroke="var(--color-ink)" strokeWidth="2.4" /></svg>
            </button>
          ))}
          <button type="button" className={`pen-tray__pen${pen === 'rubber' ? ' is-picked' : ''}`} aria-pressed={pen === 'rubber'} aria-label="Rubber" onClick={() => setPen('rubber')}>
            <svg viewBox="0 0 30 90" aria-hidden="true"><path d="M4 88 L4 24 Q4 14 15 14 Q26 14 26 24 L26 88 Z" fill="#e7a3a0" stroke="var(--color-ink)" strokeWidth="3" /><path d="M4 50 L26 50 L26 88 L4 88 Z" fill="#2f6b77" stroke="var(--color-ink)" strokeWidth="3" /></svg>
          </button>
          <button type="button" className="button button--ghost button--small" onClick={clear} disabled={!any} data-sound="none">Wipe it off</button>
          <button type="button" className="button button--small" onClick={() => setOn(false)}>Put it back</button>
        </div>
      )}
    </>
  )
}

function drawPot(D) {
  const { C } = D
  const pen = (x, top, lean, col) => {
    D.poly([[x - 5, 64], [x - 5 + lean, top + 14], [x + lean, top], [x + 5 + lean, top + 14], [x + 5, 64]], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.6 })
    D.poly([[x - 3 + lean, top + 9], [x + lean, top], [x + 3 + lean, top + 9]], { fill: col, fillStyle: 'solid', strokeWidth: 1.4, roughness: 0.3 })
    D.line(x - 4 + lean * 0.7, top + 26, x + 4 + lean * 0.7, top + 26, { stroke: col, strokeWidth: 5 })
  }
  pen(28, 14, -9, C.red); pen(42, 4, -1, '#2f6b77'); pen(58, 10, 7, C.mustard)
  D.poly([[14, 52], [76, 52], [70, 106], [20, 106]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3.4 })
  D.line(16, 64, 74, 64, { strokeWidth: 2 })
  D.curve([[26, 88], [34, 76], [40, 92], [48, 78], [54, 90], [64, 80]], { stroke: C.red, strokeWidth: 3.4 })
}
