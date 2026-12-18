import rough from 'roughjs'

/*
  A loop drawn round a word by marker when you point at it, like circling a word on paper.
  Two quick passes of a slightly wobbly rounded loop (Rough.js), the second a little off the
  first, as a hand really draws it. Its sides run straight and its ends round off, so the
  whole word sits clearly inside it with room to spare (an oval would cut across the first
  and last letters). Put it inside an element with position: relative; it stretches to fit,
  and its line keeps the same thickness.
*/
const gen = rough.generator()
const LOOP = 'M 24 4 L 176 4 Q 200 4 200 30 Q 200 56 176 56 L 24 56 Q 0 56 0 30 Q 0 4 24 4 Z'
const PASSES = gen
  .toPaths(gen.path(LOOP, { roughness: 0.9, bowing: 0.5, seed: 7, disableMultiStroke: false }))
  .filter((p) => p.d && p.stroke !== 'none')
  .map((p) => p.d)

export default function PenCircle({ className = '' }) {
  return (
    <svg className={`pen-circle ${className}`.trim()} viewBox="-4 -4 208 68" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {PASSES.map((d, i) => <path key={i} d={d} pathLength="1" className={`pen-circle__pass pen-circle__pass--${i}`} />)}
    </svg>
  )
}
