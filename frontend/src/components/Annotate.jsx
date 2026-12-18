import { useEffect, useRef } from 'react'
import { annotate } from 'rough-notation'
import { token } from './map/mapArt.js'

// A hand-drawn mark around a word, like a pen mark on a printed ticket.
// Built on Rough Notation (github.com/pshihn/rough-notation, MIT).
//   <Annotate type="circle">Dorms</Annotate>
//   types: circle, underline, box, bracket, highlight, strike-through, crossed-off
// It draws itself once, after the fonts are in and the page has settled, so it is the
// right size. If the word changes size later (a font loads, the panel resizes) the mark
// is redrawn to fit, without drawing it in again.
export default function Annotate({
  children,
  type = 'circle',
  color = '--color-accent',
  delay = 450,
  padding = 4,
  strokeWidth = 2.5,
  brackets,
  className = '',
}) {
  const ref = useRef(null)
  const paddingKey = JSON.stringify(padding)
  const bracketsKey = JSON.stringify(brackets ?? null)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    let mark = null
    let alive = true
    let lastSize = ''
    const options = {
      type,
      color: token(color, '#a71d18'),
      strokeWidth,
      padding: JSON.parse(paddingKey),
      animationDuration: 520,
      iterations: 1,
      multiline: false,
      ...(bracketsKey !== 'null' ? { brackets: JSON.parse(bracketsKey) } : {}),
    }
    const size = () => `${Math.round(element.offsetWidth)}x${Math.round(element.offsetHeight)}`

    // Draws the mark; animate only the first time
    function draw(animate) {
      mark?.remove()
      mark = annotate(element, { ...options, animate })
      mark.show()
      lastSize = size()
    }

    const ready = document.fonts?.ready ?? Promise.resolve()
    let timer = 0
    ready.then(() => {
      if (!alive) return
      timer = setTimeout(() => alive && draw(true), delay)
    })

    // Redraw when the word's box changes size (not on every tiny move)
    const observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => { if (mark && size() !== lastSize) draw(false) })
      : null
    observer?.observe(element)

    return () => {
      alive = false
      clearTimeout(timer)
      observer?.disconnect()
      mark?.remove()
    }
  }, [type, color, delay, paddingKey, strokeWidth, bracketsKey])

  // The mark's drawing is placed in the outer span (position: relative), so it moves with
  // the word, also inside a panel that scrolls
  return (
    <span className={`annotate ${className}`.trim()}>
      <span ref={ref} className="annotate__word">{children}</span>
    </span>
  )
}
