import { useEffect, useRef, useState } from 'react'
import { play } from '../sound/sound.js'
import Doodle from './doodle/Doodle.jsx'
import { sparrow } from './world/pieces.js'
import './StationClock.css'

// The station clock in the sidebar's free space, telling the real time: the second hand
// ticks, the pendulum swings, and pressing it brings the sparrow out of its little door to
// chirp the hour. It takes whatever room the links leave and goes away when there is none.
export default function StationClock() {
  const [now, setNow] = useState(() => new Date())
  const [out, setOut] = useState(false)
  const timer = useRef(0)
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => { clearInterval(t); clearTimeout(timer.current) }
  }, [])
  // seconds since midnight, so the hands never spin back past twelve
  const sec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  function chirp() {
    if (out) return
    play('bell')
    setOut(true)
    timer.current = setTimeout(() => setOut(false), 1900)
  }
  return (
    <div className="clock-room">
      <button type="button" className={`station-clock${out ? ' is-out' : ''}`} onClick={chirp} data-sound="none"
        aria-label={`Station clock: ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}>
        <span className="station-clock__pendulum"><Doodle width={40} height={90} animate={false} draw={(D) => {
          D.line(20, 0, 20, 62, { stroke: D.C.bg, strokeWidth: 3.4 })
          D.circle(20, 70, 24, { fill: D.C.mustard, fillStyle: 'solid', strokeWidth: 3 })
        }} /></span>
        <Doodle className="station-clock__case" width={150} height={170} animate={false} draw={drawCase} />
        <span className="station-clock__bird"><Doodle width={44} height={36} animate={false} draw={(D) => { D.seed = () => 5; D.group(() => sparrow(D)).setAttribute('transform', 'translate(24 32)') }} /></span>
        <svg className="station-clock__hands" viewBox="0 0 150 170" aria-hidden="true">
          <g stroke="var(--color-ink)" strokeLinecap="round" fill="none">
            <path d="M75 100 L74 74" strokeWidth="7" style={{ rotate: `${(sec / 43200) * 360}deg` }} />
            <path d="M75 101 L76 61" strokeWidth="5" style={{ rotate: `${(sec / 3600) * 360}deg` }} />
          </g>
          <path d="M75 110 L75 58" stroke="var(--color-accent)" strokeWidth="2.6" strokeLinecap="round" style={{ rotate: `${sec * 6}deg` }} />
          <circle cx="75" cy="98" r="5" fill="var(--color-ink)" />
        </svg>
      </button>
    </div>
  )
}

function drawCase(D) {
  const { C } = D
  // the little house on top, its door shut
  D.poly([[36, 44], [75, 8], [114, 44]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3.4 })
  D.rect(62, 26, 26, 22, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
  D.circle(75, 98, 122, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3.6 })
  D.circle(75, 98, 100, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6, r = k % 3 ? 42 : 38
    D.line(75 + Math.sin(a) * r, 98 - Math.cos(a) * r, 75 + Math.sin(a) * 46, 98 - Math.cos(a) * 46, { strokeWidth: k % 3 ? 2.2 : 4.4, roughness: 0.5 })
  }
}
