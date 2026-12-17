// The ink speed lines for the slide into the app (slide.css).
// Thin pointed lines rise from the page's top edge. They are drawn once into an SVG
// at fixed spots, so they look the same every time.
const INK = 'var(--color-ink)'

// 40 lines spread across the screen width (in % of the width), slightly uneven
const SPOTS = Array.from({ length: 40 }, (_, i) => 1.5 + i * 2.45 + ((i * 7) % 5) * 0.3)

// The SVG is 1000 x 1000 units, stretched over the full width and 46% of the height.
// Each line is thick at the bottom (the page's edge) and sharpens to a point upwards.
function lines() {
  return SPOTS.map((spot, i) => {
    const x = spot * 10
    const length = 320 + ((i * 173) % 560)
    const half = (3.2 + ((i * 7) % 3) * 1.6) / 2
    return `<polygon points="${x - half},1000 ${x},${1000 - length} ${x + half},1000" fill="${INK}" />`
  }).join('')
}

export function addSlideFx() {
  const box = document.createElement('div')
  box.className = 'slide-fx'
  box.setAttribute('aria-hidden', 'true')
  box.innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">${lines()}</svg>`
  document.body.appendChild(box)
  return box
}
