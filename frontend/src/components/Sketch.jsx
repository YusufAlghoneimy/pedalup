import { useEffect, useRef } from 'react'
import rough from 'roughjs'
import { token } from './map/mapArt.js'
import './Sketch.css'

// Hand-drawn shapes, like pen and marker on a printed ticket. Built on Rough.js
// (github.com/pshihn/rough, MIT), the library behind Rough Notation.
// Every shape has a fixed seed, so it is drawn the same way each time (no wobble on re-render).

// The colours come from tokens.css
const colour = (name) => token(name, '#1f140c')

// Draws into an <svg> that fills its parent, and redraws when the parent changes size
function useSketch(draw, deps, sizeFrom = 'parent') {
  const ref = useRef(null)
  useEffect(() => {
    const svg = ref.current
    if (!svg) return undefined
    const paint = () => {
      // The layout size (not the on-screen size), so a bar that is still growing in
      // (scaled down by its animation) is drawn at its full size
      const box = sizeFrom === 'parent' ? svg.parentElement : null
      const width = box ? box.offsetWidth : svg.clientWidth
      const height = box ? box.offsetHeight : svg.clientHeight
      svg.replaceChildren()
      if (width < 2 || height < 2) return
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
      draw(rough.svg(svg), svg, width, height)
    }
    paint()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(paint) : null
    observer?.observe(sizeFrom === 'parent' && svg.parentElement ? svg.parentElement : svg)
    return () => observer?.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

// A box filled with hand-drawn hatching, the size of its parent (for chart bars).
//   <span style={{ position: 'relative' }}><SketchFill fill="--color-ink" /></span>
export function SketchFill({ fill = '--color-ink', stroke = '--color-ink', seed = 1, gap = 5 }) {
  const ref = useSketch((rc, svg, w, h) => {
    svg.append(rc.rectangle(2, 2, w - 4, h - 2, {
      seed,
      roughness: 1.1,
      bowing: 0.6,
      stroke: colour(stroke),
      strokeWidth: 2.2,
      fill: colour(fill),
      fillStyle: 'hachure',
      hachureAngle: -41,
      hachureGap: gap,
      fillWeight: 1.6,
    }))
  }, [fill, stroke, seed, gap])
  return <svg ref={ref} className="sketch sketch--fill" aria-hidden="true" focusable="false" />
}

// A hand-drawn arrow that draws itself in, pointing left (at a map) from the end of a
// line of text. Put it after the text: <p>Click the map <SketchArrow /></p>
export function SketchArrow({ direction = 'left', seed = 4, colour: stroke = '--color-accent' }) {
  const ref = useSketch((rc, svg, w, h) => {
    const options = { seed, roughness: 1.3, bowing: 1.2, stroke: colour(stroke), strokeWidth: 2.6 }
    const flip = direction === 'left'
    const x0 = flip ? w - 4 : 4
    const x1 = flip ? 6 : w - 6
    const midY = h * 0.35
    // The shaft: a loose curve; then the two strokes of the head
    const shaft = rc.curve([[x0, h * 0.7], [(x0 + x1) / 2, midY - 6], [x1, h * 0.5]], options)
    const back = flip ? 12 : -12
    const head1 = rc.line(x1, h * 0.5, x1 + back, h * 0.5 - 9, options)
    const head2 = rc.line(x1, h * 0.5, x1 + back, h * 0.5 + 9, options)
    for (const part of [shaft, head1, head2]) svg.append(part)
    // Each stroke draws in, the head after the shaft
    svg.querySelectorAll('path').forEach((path, index) => {
      const length = Math.ceil(path.getTotalLength?.() || 120)
      path.style.setProperty('--length', length)
      path.style.setProperty('--at', `${index < 2 ? 0 : 380}ms`)
      path.classList.add('sketch__draw')
    })
  }, [direction, seed, stroke], 'self')
  return <svg ref={ref} className={`sketch sketch--arrow sketch--${direction}`} aria-hidden="true" focusable="false" />
}
