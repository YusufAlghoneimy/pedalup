import Doodle from './Doodle.jsx'

/*
  Small hand-drawn touches:
    <DrawnTick />   a tick that draws itself (after saving)
    <PaperClip />   a red paper clip holding a ticket
    <NewBurst />    a red "NEW" burst on something just added
    <Sparks />      four ink sparks that pop once (a number that just finished counting)
*/
export function DrawnTick({ size = 26 }) {
  return (
    <span className="bit-tick" style={{ width: size, height: size }} aria-hidden="true">
      <Doodle width={40} height={40} gap={260} delay={0} draw={(D) => {
        D.circle(20, 20, 34, { strokeWidth: 2.4, roughness: 0.8 })
        D.path([[11, 21], [18, 28], [30, 12]], { stroke: D.C.red, strokeWidth: 3.6, roughness: 0.5 })
      }} />
    </span>
  )
}

export function PaperClip() {
  return (
    <span className="bit-clip" aria-hidden="true">
      <Doodle width={40} height={90} animate={false} draw={(D) => {
        D.curve([[14, 60], [14, 14], [20, 6], [27, 8], [30, 16], [30, 70], [24, 80], [16, 76], [12, 64], [12, 28]], { stroke: D.C.red, strokeWidth: 3.4, roughness: 0.6, bowing: 0.4 })
      }} />
    </span>
  )
}

export function NewBurst() {
  return (
    <span className="bit-new" aria-label="New">
      <Doodle width={64} height={64} animate={false} draw={(D) => {
        const pts = []
        for (let k = 0; k < 20; k++) { const a = (k * Math.PI) / 10, r = k % 2 ? 22 : 31; pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]) }
        D.poly(pts, { fill: D.C.red, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.8 })
        D.text(32, 37, 'NEW', { size: 13, font: 'display', anchor: 'middle', fill: D.C.paper })
      }} />
    </span>
  )
}

export function Sparks() {
  return (
    <span className="bit-sparks" aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  )
}
