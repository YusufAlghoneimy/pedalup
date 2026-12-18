import { useEffect } from 'react'
import { play } from '../../sound/sound.js'
import './moments.css'

// Keep in step with moments.css
const PRINT_MS = 1300 // the paper feeds out of the printer, line by line
const TEAR_MS = 1500 // then it is torn off

// The ride's receipt prints out of a slot, line by line with a dot-matrix chatter,
// and is torn off (end of a ride).
// lines = [{ label, value }], total = { label, value } (the red last line)
export default function Receipt({ title = 'PedalUp', lines, total, footer }) {
  useEffect(() => {
    const stopPrinter = play('printer', 0.05)
    const stopTear = play('tear', TEAR_MS / 1000)
    return () => {
      stopPrinter()
      stopTear()
    }
  }, [])

  return (
    <div className="receipt-moment">
      <div className="receipt-printer" aria-hidden="true"><span className="receipt-printer__slot" /></div>
      <div className="receipt-feed">
        <div className="receipt" style={{ '--print-ms': `${PRINT_MS}ms`, '--tear-ms': `${TEAR_MS}ms` }}>
          <p className="receipt__title">{title}</p>
          <dl className="receipt__lines">
            {lines.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {total && (
            <p className="receipt__total">
              <span>{total.label}</span>
              <span>{total.value}</span>
            </p>
          )}
          {footer && <p className="receipt__footer">{footer}</p>}
        </div>
      </div>
    </div>
  )
}
