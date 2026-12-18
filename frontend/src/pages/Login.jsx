import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Ticket from '../components/ticket/Ticket.jsx'
import Stamp from '../components/ticket/Stamp.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import PasswordField from '../components/PasswordField.jsx'
import { STAMP_MS, loginMessage, signalAuth } from './authHelpers.js'
import { slideIntoApp } from '../motion/slideIntoApp.js'
import SoundToggle from '../sound/SoundToggle.jsx'
import SceneButton from '../components/SceneButton.jsx'
import MotionToggle from '../motion/MotionToggle.jsx'
import InstallButton from '../components/InstallButton.jsx'
import './auth.css'
import AuthArt from '../components/AuthArt.jsx'

// US-003. Log in as a rider or an admin. Riders go to /stations, admins to /admin/stats.
export default function Login() {
  const { user, checkLogin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [admitted, setAdmitted] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { user: loggedIn, finish } = await checkLogin(email.trim(), password)
      const fallback = loggedIn.role === 'admin' ? '/admin/stats' : '/stations'
      setAdmitted(true)
      signalAuth(true)
      // Let the stamp land, then slide into the app
      timer.current = setTimeout(() => {
        slideIntoApp(() => {
          finish()
          navigate(location.state?.from || fallback, { replace: true })
        })
      }, STAMP_MS)
    } catch (err) {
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
        <h1>Log in</h1>
        <form onSubmit={handleSubmit} className="form">
          <fieldset disabled={busy}>
            <div className="field">
              <label htmlFor="login-email">GIU e-mail</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <PasswordField
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            {error && <p role="alert" className="error">{error}</p>}
            <button type="submit" className="button" data-sound="none">
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </fieldset>
        </form>
        {admitted && <Stamp date={ticketDate()} />}
      </Ticket>
      <p className="muted auth-switch">
        No account yet? <Link to="/register">Create one</Link>
      </p>
      <div className="auth-sound">
        <SoundToggle />
        <MotionToggle />
        <InstallButton />
      </div>
    </>
  )
}
