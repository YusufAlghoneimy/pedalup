// A few pen ticks fly out from under the pointer when a button is pressed, in the way an
// animator scribbles an impact: three quick drawings, then gone. One listener for the app.
const NS = 'http://www.w3.org/2000/svg'

function burst(x, y, dark) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '-50 -50 100 100')
  svg.setAttribute('class', 'ink-burst')
  svg.style.left = `${x}px`
  svg.style.top = `${y}px`
  const turn = Math.random() * 0.8, n = 7
  const col = dark ? 'var(--color-highlight)' : 'var(--color-ink)'
  for (let f = 0; f < 3; f++) {
    let d = ''
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.25
      const r1 = 15 + f * 9 + Math.random() * 3, len = [9, 12, 5][f] * (0.7 + Math.random() * 0.6)
      const bow = (Math.random() - 0.5) * 5
      const [x1, y1, x2, y2] = [Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * (r1 + len), Math.sin(a) * (r1 + len)]
      d += `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${((x1 + x2) / 2 + bow).toFixed(1)} ${((y1 + y2) / 2 - bow).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
    }
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', d)
    p.setAttribute('stroke', col)
    p.style.animationDelay = `${f * 80}ms`
    svg.append(p)
  }
  document.body.append(svg)
  setTimeout(() => svg.remove(), 340)
}

const PRESSES = '.button, .pill[aria-pressed], button.pill, .sidebar__link, .report__quick-chip, .sticky, .scene-button, .map-bar__filter'
export function startInkBursts() {
  document.addEventListener('pointerdown', (e) => {
    if (e.button || document.documentElement.dataset.motion === 'off') return
    const el = e.target.closest?.(PRESSES)
    if (!el || el.matches(':disabled') || el.getAttribute('aria-current') === 'page') return
    burst(e.clientX, e.clientY, Boolean(el.closest('.sidebar, .map-bar')))
  }, { passive: true })
}
