import { useState } from 'react'
import Icon from '../icons/Icon.jsx'
import './deco.css'

/*
  A sticky note taped to the page, handwritten, with a moving icon. With more than one note,
  a click turns to the next one (the note flips like a page).
    <StickyNote notes={[{ icon: 'bell', title: 'Ring twice', text: '…' }]} tone="mustard" tilt={-2} />
  tone: mustard, paper or pink. tilt: degrees.
*/
export default function StickyNote({ notes, tone = 'mustard', tilt = -2, className = '' }) {
  const [index, setIndex] = useState(0)
  const [turn, setTurn] = useState(0) // bumps the flip animation
  if (!notes?.length) return null
  const note = notes[index % notes.length]
  const many = notes.length > 1
  const next = () => {
    if (!many) return
    setIndex((i) => (i + 1) % notes.length)
    setTurn((t) => t + 1)
  }
  const Tag = many ? 'button' : 'div'
  return (
    <Tag
      type={many ? 'button' : undefined}
      className={`sticky sticky--${tone} ${className}`.trim()}
      style={{ '--tilt': `${tilt}deg` }}
      onClick={next}
      aria-label={many ? `${note.title ?? ''} ${note.text}. Next note` : undefined}
    >
      <span className="sticky__tape" aria-hidden="true" />
      <span key={turn} className="sticky__body">
        {note.icon && <Icon name={note.icon} size={44} className="sticky__icon" />}
        {note.title && <span className="sticky__title">{note.title}</span>}
        <span className="sticky__text">{note.text}</span>
      </span>
      {many && <span className="sticky__more" aria-hidden="true">{index + 1} of {notes.length}, tap for the next</span>}
    </Tag>
  )
}
