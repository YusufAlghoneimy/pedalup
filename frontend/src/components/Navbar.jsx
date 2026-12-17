import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const riderLinks = [
  ['/stations', 'Stations'],
  ['/bikes', 'Bikes'],
  ['/unlock', 'Unlock'],
  ['/ride', 'Ride'],
  ['/history', 'History'],
  ['/profile', 'Profile'],
]
const adminLinks = [
  ['/admin/stats', 'Statistics'],
  ['/admin/stations', 'Stations'],
  ['/admin/bikes', 'Bikes'],
  ['/admin/reports', 'Reports'],
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  const links = user.role === 'admin' ? adminLinks : riderLinks
  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <span className="navbar__brand">PedalUp</span>
      <nav aria-label="Main" className="navbar__links">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} className="navbar__link">
            {label}
          </NavLink>
        ))}
      </nav>
      <button type="button" className="button button--ghost" onClick={handleLogout}>
        Log out
      </button>
    </header>
  )
}
