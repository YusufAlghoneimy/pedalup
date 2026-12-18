import Icon from '../icons/Icon.jsx'
import './deco.css'

/*
  Little moving stars, hearts and sparkles scattered on a card or ticket, in spots that are
  free. The parent needs position: relative.
    <Sprinkles items={[{ name: 'star', top: 12, right: 18, size: 26 }, …]} />
  top / right / bottom / left in px (any two).
*/
export default function Sprinkles({ items }) {
  return items.map(({ name, size = 24, ...at }, i) => (
    <span key={i} className="sprinkle" style={{ ...at, width: size, height: size }} aria-hidden="true">
      <Icon name={name} size={size} />
    </span>
  ))
}
