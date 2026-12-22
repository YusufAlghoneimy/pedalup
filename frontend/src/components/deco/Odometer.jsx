import { useEffect, useState } from 'react'
import './deco.css'

// A bike computer from before screens: number drums that roll round to the value, the last
// one (tenths) in red. Press it and it runs up again.
export default function Odometer({ value, digits = 1, places = 4 }) {
  const [run, setRun] = useState(0)
  const [shown, setShown] = useState(null)
  const text = Number(value || 0).toFixed(digits).replace('.', '').padStart(places + digits, '0').slice(-(places + digits))
  useEffect(() => {
    const t = setTimeout(() => setShown(text), run ? 60 : 350)
    return () => clearTimeout(t)
  }, [text, run])
  const again = () => { setShown(null); setRun((n) => n + 1) }
  return (
    <button type="button" className="odometer" onClick={again} aria-label={`${Number(value || 0).toFixed(digits)} km. Run it again`}>
      {[...text].map((ch, i) => {
        const tenth = i >= places
        // every drum turns at least once round; the ones further right turn more, as on a real one
        const turns = shown ? 10 * Math.min(3, i) + Number(ch) : 0
        return (
          <span key={i} className={`odometer__drum${tenth ? ' odometer__drum--tenth' : ''}`}>
            <span
              key={run}
              className="odometer__strip number"
              style={{ transform: `translateY(${-turns * 1.3}em)`, transitionDuration: shown ? `${900 + i * 260}ms` : '0ms' }}
            >
              {Array.from({ length: 41 }, (_, k) => <span key={k}>{k % 10}</span>)}
            </span>
          </span>
        )
      })}
    </button>
  )
}
