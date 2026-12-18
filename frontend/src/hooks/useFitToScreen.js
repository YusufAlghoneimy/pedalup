import { useLayoutEffect } from 'react'

/*
  Shrinks a block (CSS zoom) just enough that it fits the window's height, so a page that
  should never scroll (Login, Register) fits at the browser's normal 100% zoom.
  Only while `when` is true and the media query matches; it never makes things bigger.
  margin: space to keep free at the bottom (px, or a function giving px).
*/
export default function useFitToScreen(ref, { when = true, media = 'all', margin = 16, deps = [] } = {}) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !when) return undefined
    const query = window.matchMedia(media)
    let frame = 0
    const fit = () => {
      el.style.zoom = ''
      if (!query.matches) return
      const natural = el.scrollHeight
      const top = el.getBoundingClientRect().top + window.scrollY
      const room = window.innerHeight - top - (typeof margin === 'function' ? margin() : margin)
      if (natural > room) el.style.zoom = String(Math.max(0.6, room / natural))
    }
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit) }
    fit()
    window.addEventListener('resize', later)
    query.addEventListener?.('change', later)
    // fonts and the page's own content can change its height after the first draw
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(later) : null
    for (const child of el.children) observer?.observe(child)
    document.fonts?.ready?.then(later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', later)
      query.removeEventListener?.('change', later)
      observer?.disconnect()
      el.style.zoom = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when, media, margin, ...deps])
}
