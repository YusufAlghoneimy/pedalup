import { useId, useState } from 'react'

// A password box with a Show/Hide button, for Login and Register.
// hint is the short line under the box; problem = true colours it as a problem. While
// Caps Lock is on, a small tag says so inside the box, so the ticket never changes size.
export default function PasswordField({ label = 'Password', value, onChange, onBlur, autoComplete, hint, problem = false, disabled = false }) {
  const id = useId()
  const hintId = `${id}-hint`
  const [shown, setShown] = useState(false)
  // a note under the box while Caps Lock is on, so a password isn't typed in capitals
  const [caps, setCaps] = useState(false)
  const checkCaps = (e) => setCaps(Boolean(e.getModifierState?.('CapsLock')))
  const capsId = `${id}-caps`
  const line = hint

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <span className="password-field__box">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={onChange}
          onBlur={(e) => { setCaps(false); onBlur?.(e) }}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          disabled={disabled}
          aria-invalid={problem || undefined}
          aria-describedby={[line && hintId, caps && capsId].filter(Boolean).join(' ') || undefined}
        />
        {caps && <span id={capsId} className="password-field__caps" aria-live="polite">Caps Lock on</span>}
        </span>
        <button
          type="button"
          className="button button--ghost button--small"
          aria-pressed={shown}
          aria-controls={id}
          onClick={() => setShown(!shown)}
          disabled={disabled}
        >
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {line && <p id={hintId} className={`field__hint${problem ? ' field__hint--problem' : ''}`} aria-live="polite">{line}</p>}
    </div>
  )
}
