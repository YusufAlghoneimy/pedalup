import { useId, useState } from 'react'

// A password box with a Show/Hide button, for Login and Register.
// hint is the short line under the box; problem = true colours it as a problem.
export default function PasswordField({ label = 'Password', value, onChange, onBlur, autoComplete, hint, problem = false, disabled = false }) {
  const id = useId()
  const hintId = `${id}-hint`
  const [shown, setShown] = useState(false)

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={problem || undefined}
          aria-describedby={hint ? hintId : undefined}
        />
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
      {hint && <p id={hintId} className={`field__hint${problem ? ' field__hint--problem' : ''}`}>{hint}</p>}
    </div>
  )
}
