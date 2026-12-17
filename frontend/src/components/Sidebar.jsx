import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import SoundToggle from '../sound/SoundToggle.jsx'

// Each role sees its own pages. Add a page here when you add its route in App.jsx.
const riderLinks = [
  ['/stations', 'Stations'],
  ['/bikes', 'Bikes'],
  ['/unlock', 'Unlock a bike'],
  ['/ride', 'My ride'],
  ['/history', 'History'],
  ['/report', 'Report damage'],
  ['/profile', 'Profile'],
]
const adminLinks = [
  ['/admin/stats', 'Overview'],
  ['/admin/stations', 'Stations'],
  ['/admin/bikes', 'Bikes'],
  ['/admin/reports', 'Reports'],
]

// "admin@giu-uni.de" -> "AD"
function initials(user) {
  if (user.role === 'admin') return 'AD'
  return (user.email || 'PU').slice(0, 2).toUpperCase()
}

// The red "Box office" sidebar. On phones it becomes a top bar with a Menu button.
export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [openFor, setOpenFor] = useState(null) // the page the phone menu was opened on
  const open = openFor === pathname              // so it closes by itself after a link is tapped

  if (!user) return null
  const links = user.role === 'admin' ? adminLinks : riderLinks

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className={`sidebar${open ? ' sidebar--open' : ''}`}>
      <Link to="/" className="sidebar__brand">Pedal<br />Up</Link>

      <button
        type="button"
        className="button button--dark button--small sidebar__toggle"
        aria-expanded={open}
        aria-controls="sidebar-nav"
        onClick={() => setOpenFor(open ? null : pathname)}
      >
        {open ? 'Close' : 'Menu'}
      </button>

      <nav id="sidebar-nav" aria-label="Main" className="sidebar__nav">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} className="sidebar__link">
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user">
          <span className="sidebar__badge" aria-hidden="true">{initials(user)}</span>
          <span className="sidebar__email">
            <span className="sidebar__role">{user.role}</span>
            {user.email}
          </span>
        </div>
        <SoundToggle />
        <button type="button" className="button button--dark" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </aside>
  )
}
