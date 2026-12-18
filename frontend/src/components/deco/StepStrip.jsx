import Icon from '../icons/Icon.jsx'
import './deco.css'

/*
  A short comic strip of steps, each a small panel with a moving icon and a handwritten
  caption, joined by arrows that nudge forward.
    <StepStrip title="How a ride goes" steps={[{ icon: 'lock', title: 'Unlock', text: '…' }, …]} />
  vertical: the panels stack (for a narrow column).
*/
export default function StepStrip({ title, steps, vertical = false, className = '' }) {
  return (
    <section className={`steps${vertical ? ' steps--vertical' : ''} ${className}`.trim()}>
      {title && <h2 className="steps__title">{title}</h2>}
      <ol className="steps__list">
        {steps.map((step, i) => (
          <li key={step.title} className="steps__item" style={{ '--tilt': `${i % 2 ? 1.2 : -1.2}deg` }}>
            <span className="steps__number">{i + 1}</span>
            <Icon name={step.icon} size={52} className="steps__icon" />
            <span className="steps__name">{step.title}</span>
            <span className="steps__text">{step.text}</span>
            {i < steps.length - 1 && <Icon name="nudge" size={40} className="steps__arrow" />}
          </li>
        ))}
      </ol>
    </section>
  )
}
