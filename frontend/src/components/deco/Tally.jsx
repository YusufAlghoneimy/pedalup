import Doodle from '../doodle/Doodle.jsx'
import './deco.css'

// A number kept the old way, in pen strokes: four and one across. Draws itself in stroke by
// stroke. Past `most` it stops counting (the big number beside it says the rest).
export default function Tally({ value, most = 15, colour = 'ink' }) {
  const n = Math.min(most, Math.max(0, Math.floor(value || 0)))
  const groups = Math.max(1, Math.ceil(n / 5))
  const width = groups * 50
  if (n === 0) return null
  return (
    <span className="tally" style={{ width }} aria-hidden="true">
      <Doodle width={width} height={44} deps={[n]} delay={500} gap={110} draw={(D) => {
        const pen = { stroke: D.C[colour], strokeWidth: 3.6, roughness: 1.4 }
        for (let i = 0; i < n; i++) {
          const g = Math.floor(i / 5), k = i % 5, x = g * 50 + 6 + k * 8
          if (k < 4) D.line(x + 1, 6 + (i % 3), x - 1, 38 - (i % 2) * 2, pen)
          else D.line(g * 50 + 1, 33, g * 50 + 38, 11, { ...pen, stroke: D.C.red })
        }
      }} />
    </span>
  )
}
