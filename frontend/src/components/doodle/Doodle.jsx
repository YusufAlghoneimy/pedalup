import { useEffect, useLayoutEffect, useRef } from 'react'
import { createKit } from './kit.js'

/*
  A hand-drawn picture. draw(D, size) is called once the fonts are in, with the kit (kit.js)
  and the drawing's size; it draws again when `deps` change.
    <Doodle width={600} height={400} draw={(D) => D.sun(80, 80, 100)} />
  width/height set the drawing's own units (its viewBox); the picture scales to its box.
  Without them the drawing uses its box's real size in pixels (and redraws if that changes).
  redrawOnResize: redraw (without drawing in again) when the box changes size anyway.
*/
export default function Doodle({ draw, deps = [], width, height, animate = true, className = '', label, seed = 1, delay, gap, redrawOnResize = false }) {
  const ref = useRef(null)
  const drawRef = useRef(draw)
  useLayoutEffect(() => { drawRef.current = draw })

  useEffect(() => {
    const svg = ref.current
    if (!svg) return undefined
    let alive = true
    let lastSize = ''
    const paint = (animateNow) => {
      const w = width ?? svg.clientWidth
      const h = height ?? svg.clientHeight
      if (!w || !h) return
      lastSize = `${svg.clientWidth}x${svg.clientHeight}`
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      svg.replaceChildren()
      const D = createKit(svg, { animate: animateNow, firstSeed: seed, ...(delay != null && { delay }), ...(gap != null && { gap }) })
      drawRef.current(D, { width: w, height: h })
    }
    // wait for the handwriting and heading fonts, so text is measured and drawn in them
    const ready = document.fonts?.load
      ? Promise.all([document.fonts.load('700 20px Kalam'), document.fonts.load('400 20px "Bowlby One"')]).catch(() => null)
      : Promise.resolve()
    ready.then(() => alive && paint(animate))
    // A drawing sized by its box redraws (without drawing in again) when the box changes size;
    // so does one that measures the page around it (redrawOnResize)
    const observer = (width == null || redrawOnResize) && typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (`${svg.clientWidth}x${svg.clientHeight}` !== lastSize) paint(false)
        })
      : null
    observer?.observe(svg)
    return () => {
      alive = false
      observer?.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, animate, seed, ...deps])

  return (
    <svg
      ref={ref}
      className={`doodle ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    />
  )
}
