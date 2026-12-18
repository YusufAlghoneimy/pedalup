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
