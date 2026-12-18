import Icon from './icons/Icon.jsx'

// "Loading…" with a hand-drawn bike whose wheels turn while it waits
export default function Loading({ children }) {
  return (
    <p className="muted loading-line" role="status">
      <Icon name="bike" size={26} /> {children}
    </p>
  )
}
