import { useEffect, useRef, useState } from 'react'

// A number that counts up to its value when it first shows (and glides to a new value
// when it changes), e.g. <CountUp value={12.5} digits={1} />. About 0.7 s, slowing at the end.
export default function CountUp({ value, digits = 0, duration = 700 }) {
  const target = Number(value) || 0
  const [shown, setShown] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    const start = performance.now()
    const begin = from.current
    let frame = 0
    function step(now) {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      const current = begin + (target - begin) * eased
      setShown(current)
      from.current = current
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return <span className="count-up">{shown.toFixed(digits)}</span>
}
