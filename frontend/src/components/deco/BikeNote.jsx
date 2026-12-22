import Icon from '../icons/Icon.jsx'
import './deco.css'

/*
  A few handwritten words about a bike, with a moving icon, for the space in a bike's row:
  "ready to roll" with turning wheels, "getting fixed" with a turning wrench, and so on.
  The words change from bike to bike, so the list does not repeat itself.
*/
const NOTES = {
  available: { icon: 'bike', words: ['ready to roll', 'good to go', 'tyres pumped', 'waiting for you', 'fresh and ready'] },
  in_use: { icon: 'riding', words: ['out on the road', 'someone is riding', 'on a trip right now'] },
  maintenance: { icon: 'wrench', words: ['getting fixed', 'in for a tune-up', 'back soon'] },
  out_of_service: { icon: 'moon', words: ['resting for now', 'taking a break', 'off the road'] },
}

export default function BikeNote({ status, id = 0 }) {
  const note = NOTES[status]
  if (!note) return null
  return (
    <span className={`row-note${status === 'out_of_service' ? ' row-note--red' : ''}`} aria-hidden="true">
      <Icon name={note.icon} size={30} />
      {note.words[id % note.words.length]}
    </span>
  )
}

