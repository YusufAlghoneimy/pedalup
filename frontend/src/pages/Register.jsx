import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import client, { errorMessage } from '../api/client.js'
import Ticket from '../components/ticket/Ticket.jsx'
import Stamp from '../components/ticket/Stamp.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import PasswordField from '../components/PasswordField.jsx'
import { MIN_PASSWORD, STAMP_MS, isGiuEmail, loginMessage, signalAuth } from './authHelpers.js'
import { slideIntoApp } from '../motion/slideIntoApp.js'
import SoundToggle from '../sound/SoundToggle.jsx'
import SceneButton from '../components/SceneButton.jsx'
import MotionToggle from '../motion/MotionToggle.jsx'
import InstallButton from '../components/InstallButton.jsx'
import './auth.css'
import AuthArt from '../components/AuthArt.jsx'

// "Needs 3 more characters"
const missingText = (n) => `Needs ${n} more character${n === 1 ? '' : 's'}`

// US-001. A new rider signs up with a GIU e-mail. The API does not log in after
// POST /auth/register, so we log in right after with the same e-mail and password.
export default function Register() {
  const { user, checkLogin } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const [error, setError] = useState('')
  const [created, setCreated] = useState(false) // account made, but the log in after it failed
  const [busy, setBusy] = useState(false)
  const [admitted, setAdmitted] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  if (user) return <Navigate to="/" replace />

  const emailOk = isGiuEmail(email)
  const passwordOk = password.length >= MIN_PASSWORD
  const showEmailProblem = touched.email && !emailOk
  const showPasswordProblem = touched.password && !passwordOk

  async function handleSubmit(event) {
    event.preventDefault()
    setTouched({ email: true, password: true })
    setError('')
    if (!emailOk || !passwordOk) return signalAuth(false)

    setBusy(true)
    try {
      await client.post('/auth/register', { email: email.trim(), password })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
      signalAuth(false)
      return
    }

    try {
      const { finish } = await checkLogin(email.trim(), password)
      setAdmitted(true)
      signalAuth(true)
      timer.current = setTimeout(() => {
        slideIntoApp(() => {
          finish()
          navigate('/stations', { replace: true })
        })
      }, STAMP_MS)
    } catch (err) {
      setCreated(true)
      setError(loginMessage(err))
      setBusy(false)
      signalAuth(false)
    }
  }

  return (
    <>
      <AuthArt />
      <Ticket
        className="auth-ticket"
        stub={
          <>
            <span className="ticket__stub-title">Admit one</span>
            <SceneButton />
            <span className="number ticket__stub-number">{ticketDate()}</span>
          </>
        }
      >
        <h1>Create account</h1>
        <form onSubmit={handleSubmit} className="form" noValidate>
          <fieldset disabled={busy || created}>
            <div className="field">
              <label htmlFor="register-email">GIU e-mail</label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                aria-invalid={showEmailProblem || undefined}
                aria-describedby="register-email-hint"
              />
              <p id="register-email-hint" className={`field__hint${showEmailProblem ? ' field__hint--problem' : ''}`}>
                {showEmailProblem ? 'Use your GIU e-mail, ending in @giu-uni.de' : 'Ends in @giu-uni.de'}
              </p>
            </div>
            <PasswordField
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              autoComplete="new-password"
              hint={showPasswordProblem ? missingText(MIN_PASSWORD - password.length) : `At least ${MIN_PASSWORD} characters`}
              problem={showPasswordProblem}
            />
            {error && (
              <p role="alert" className="error">
                {created ? `Your account is ready, but logging in failed: ${error}` : error}
              </p>
            )}
            <button type="submit" className="button" data-sound="none">
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </fieldset>
        </form>
        {admitted && <Stamp date={ticketDate()} />}
      </Ticket>
      <p className="muted auth-switch">
        {created ? 'Your account is ready.' : 'Already have an account?'} <Link to="/login">Log in</Link>
      </p>
      <div className="auth-sound">
        <SoundToggle />
        <MotionToggle />
        <InstallButton />
      </div>
    </>
  )
}
