import rough from 'roughjs'

/*
  A loop drawn round something by marker when you point at it, like circling a word on paper.
  Two quick passes of a slightly wobbly oval (Rough.js), the second a little off the first,
  as a hand really draws it. Put it inside an element with position: relative; it stretches
  to fit, and its line keeps the same thickness.
*/
const gen = rough.generator()
const PASSES = gen
  .toPaths(gen.ellipse(100, 30, 190, 52, { roughness: 1.1, bowing: 0.6, seed: 7, curveStepCount: 14, disableMultiStroke: false }))
  .filter((p) => p.d && p.stroke !== 'none')
  .map((p) => p.d)

export default function PenCircle({ className = '' }) {
  return (
    <svg className={`pen-circle ${className}`.trim()} viewBox="-4 -4 208 68" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {PASSES.map((d, i) => <path key={i} d={d} pathLength="1" className={`pen-circle__pass pen-circle__pass--${i}`} />)}
    </svg>
  )
}
