import Doodle from './Doodle.jsx'

// A line of tyre tracks that rolls in from the left: a quiet divider at the end of a page
export default function TyreTracks() {
  return (
    <Doodle
      className="tyre-tracks"
      gap={18}
      delay={1200}
      draw={(D, { width }) => {
        for (let x = 4; x < width - 24; x += 24) {
          D.line(x, 18, x + 11, 6, { strokeWidth: 2.5, stroke: D.C.muted, roughness: 0.8 })
          D.line(x + 11, 18, x + 22, 6, { strokeWidth: 2.5, stroke: D.C.muted, roughness: 0.8 })
        }
      }}
    />
  )
}
