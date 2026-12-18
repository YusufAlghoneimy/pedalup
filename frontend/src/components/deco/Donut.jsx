import Doodle from '../doodle/Doodle.jsx'
import Icon from '../icons/Icon.jsx'
import './deco.css'

/*
  A hand-drawn ring chart with a legend of moving icons, e.g. the fleet by status.
    <Donut slices={[{ label: 'Free to hire', value: 6, colour: 'mustard', icon: 'bike' }, …]} centre="8 bikes" />
  colour: mustard, red, ink, green or pink.
*/
export default function Donut({ slices, centre, onPick }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  return (
    <div className="donut">
      <span className="donut__chart">
        <Doodle width={200} height={200} deps={[slices.map((s) => s.value).join(','), centre]} gap={70} label={slices.map((s) => `${s.label} ${s.value}`).join(', ')}
          draw={(D) => drawRing(D, slices, total, centre)} />
      </span>
      <ul className="donut__legend">
        {slices.map((s) => (
          <li key={s.label}>
            <button type="button" className="donut__key" onClick={onPick ? () => onPick(s) : undefined} disabled={!onPick}>
              <Icon name={s.icon} size={30} />
              <span className="donut__swatch" style={{ background: swatch(s.colour) }} />
              <span className="donut__label">{s.label}</span>
              <span className="donut__value number">{s.value}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const swatch = (c) => ({ mustard: '#e9ac1c', red: '#a71d18', ink: '#1f140c', green: '#7a8f3a', pink: '#f2c9c0' }[c] ?? c)

function drawRing(D, slices, total, centre) {
  const { C } = D
  const cx = 100, cy = 100, r1 = 86, r2 = 52
  let start = -Math.PI / 2
  for (const s of slices) {
    if (!s.value || !total) continue
    const end = start + (s.value / total) * Math.PI * 2
    const pts = []
    const steps = Math.max(3, Math.ceil((end - start) / 0.2))
    for (let k = 0; k <= steps; k++) { const a = start + ((end - start) * k) / steps; pts.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]) }
    for (let k = steps; k >= 0; k--) { const a = start + ((end - start) * k) / steps; pts.push([cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]) }
    const colour = { mustard: C.mustard, red: C.red, ink: C.ink, green: C.green, pink: '#f2c9c0' }[s.colour] ?? s.colour
    D.poly(pts, { fill: colour, fillStyle: s.colour === 'mustard' || s.colour === 'green' ? 'hachure' : 'solid', hachureGap: 5, fillWeight: 2, strokeWidth: 2.4, roughness: 0.8 })
    start = end
  }
  if (!total) D.circle(cx, cy, r1 * 2, { strokeWidth: 2.4 })
  D.text(cx, cy + 4, centre.split(' ')[0], { size: 34, anchor: 'middle', font: 'display' })
  D.text(cx, cy + 26, centre.split(' ').slice(1).join(' '), { size: 15, anchor: 'middle', font: 'hand', weight: 700 })
}
