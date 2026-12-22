import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import client from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import usePolling from '../hooks/usePolling.js'
import SoundToggle from '../sound/SoundToggle.jsx'
import MotionToggle from '../motion/MotionToggle.jsx'
import InstallButton from './InstallButton.jsx'
import CommandMenu from './CommandMenu.jsx'
import Icon from './icons/Icon.jsx'
import PenCircle from './doodle/PenCircle.jsx'
import StationClock from './StationClock.jsx'
import { rollShutter } from './moments/shutter.js'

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

// Each link's hand-drawn icon (icons/Icon.jsx)
const LINK_ICON = {
  '/stations': 'pin', '/bikes': 'bike', '/unlock': 'lock', '/ride': 'watch', '/history': 'receipt',
  '/report': 'wrench', '/profile': 'ticket',
  '/admin/stats': 'chart', '/admin/stations': 'pin', '/admin/bikes': 'bike', '/admin/reports': 'bell',
}

// A small live number beside some links: free bikes for riders, open reports for admins
const COUNT_WORDS = {
  '/stations': (n) => `${n} free ${n === 1 ? 'bike' : 'bikes'}`,
  '/admin/reports': (n) => `${n} open ${n === 1 ? 'report' : 'reports'}`,
}
const loadCounts = {
  rider: () => client.get('/stations').then(({ data }) => ({
    '/stations': data.reduce((sum, s) => sum + (Number(s.free_bikes) || 0), 0),
  })),
  admin: () => client.get('/reports', { params: { status: 'open' } }).then(({ data }) => ({ '/admin/reports': data.length })),
}
const noCounts = () => Promise.resolve({})

function useLinkCounts(role) {
  const load = role ? loadCounts[role] ?? noCounts : noCounts
  const { data } = usePolling(load, 60000)
  return data ?? {}
}

// "admin@giu-uni.de" -> "AD"
function initials(user) {
  if (user.role === 'admin') return 'AD'
  return (user.email || 'PU').slice(0, 2).toUpperCase()
}

// The red "Box office" sidebar (ink for admins). On phones it becomes a top bar with a Menu button.
export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [openFor, setOpenFor] = useState(null) // the page the phone menu was opened on
  const open = openFor === pathname              // so it closes by itself after a link is tapped

  const navRef = useRef(null)
  const marker = useActiveMarker(navRef, pathname, Boolean(user))
  const counts = useLinkCounts(user?.role)

  if (!user) return null
  const isAdmin = user.role === 'admin'
  const links = isAdmin ? adminLinks : riderLinks

  function handleLogout() {
    // the box office closes: the shutter rolls down, and up again on the login page
    rollShutter(() => {
      logout()
      navigate('/login', { replace: true })
    })
  }

  return (
    <aside className={`sidebar${isAdmin ? ' sidebar--admin' : ''}${open ? ' sidebar--open' : ''}`}>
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

      <nav id="sidebar-nav" aria-label="Main" className="sidebar__nav" ref={navRef}>
        {/* The "you are here" block. It slides to the page you open instead of jumping. */}
        <span className={`sidebar__marker${marker.moving ? ' sidebar__marker--moving' : ''}`} style={marker.style} aria-hidden="true" />
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} className="sidebar__link">
            {({ isActive }) => (
              <>
                <Icon name={LINK_ICON[to]} size={29} light={!isActive} className="sidebar__icon" />
                <span className="sidebar__label">{label}<PenCircle /></span>
                {counts[to] != null && (
                  <span className="sidebar__count number" aria-label={COUNT_WORDS[to]?.(counts[to])}>{counts[to]}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <StationClock />

      <CommandMenu role={user.role} links={links} />

      <div className="sidebar__footer">
        <button
          type="button"
          className="button button--ghost button--small sidebar__jump"
          onClick={() => window.dispatchEvent(new Event('pedalup:jump'))}
        >
          Jump to <kbd className="sidebar__kbd">Ctrl K</kbd>
        </button>
        <div className="sidebar__user">
          <span className="sidebar__badge" aria-hidden="true">{initials(user)}</span>
          <span className="sidebar__email">
            <span className="sidebar__role">{user.role}</span>
            {user.email}
          </span>
        </div>
        <InstallButton />
        <div className="sidebar__toggles">
          <SoundToggle />
          <MotionToggle />
        </div>
        <button type="button" className="button button--dark" onClick={handleLogout} data-sound="none">
          Log out
        </button>
      </div>
    </aside>
  )
}

// Where the "you are here" block sits: over the current page's link. It measures that
// link after every page change (and when the window height changes the link sizes).
// The first placement jumps; from then on the block slides.
function useActiveMarker(navRef, pathname, signedIn) {
  const [box, setBox] = useState(null)
  const [moving, setMoving] = useState(false)

  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return undefined
    function measure() {
      const link = nav.querySelector('.sidebar__link.active')
      setBox(link && link.offsetHeight ? { top: link.offsetTop, height: link.offsetHeight } : null)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined // very old browsers and the test runner
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [navRef, pathname, signedIn])

  // Switch the sliding on one frame after the block was first placed
  const placed = box !== null
  useEffect(() => {
    if (!placed || moving) return undefined
    const frame = requestAnimationFrame(() => setMoving(true))
    return () => cancelAnimationFrame(frame)
  }, [placed, moving])

  return {
    moving,
    style: box ? { transform: `translateY(${box.top}px)`, height: `${box.height}px` } : { opacity: 0 },
  }
}
