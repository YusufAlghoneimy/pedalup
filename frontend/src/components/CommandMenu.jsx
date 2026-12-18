import { useEffect, useState } from 'react'
import { Command } from 'cmdk'
import { useNavigate } from 'react-router-dom'
import client from '../api/client.js'
import './CommandMenu.css'

// Jump anywhere: press Ctrl + K (Cmd + K on a Mac), or "Jump to" in the sidebar, and type
// a page or a station. Built on cmdk (github.com/pacocoursey/cmdk, MIT); the look is ours.
// Other parts of the app open it with: window.dispatchEvent(new Event('pedalup:jump'))
export default function CommandMenu({ role, links }) {
  const [open, setOpen] = useState(false)
  const [stations, setStations] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    function onKey(event) {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        setOpen((now) => !now)
      }
    }
    const onJump = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pedalup:jump', onJump)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pedalup:jump', onJump)
    }
  }, [])

  // The station names, fresh each time the menu opens
  useEffect(() => {
    if (!open) return undefined
    let active = true
    client.get('/stations').then(({ data }) => active && setStations(data)).catch(() => {})
    return () => { active = false }
  }, [open])

  function go(to) {
    setOpen(false)
    navigate(to)
  }

  const stationLink = (s) => (role === 'admin' ? '/admin/stations' : `/bikes?station=${s.station_id}&status=available`)

  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Jump to" className="jump" overlayClassName="jump__overlay">
      <Command.Input className="jump__input" placeholder="Jump to a page or a station" />
      <Command.List className="jump__list">
        <Command.Empty className="jump__empty">Nothing by that name.</Command.Empty>
        <Command.Group heading="Pages" className="jump__group">
          {links.map(([to, label]) => (
            <Command.Item key={to} value={`page ${label}`} onSelect={() => go(to)} className="jump__item">
              {label}
            </Command.Item>
          ))}
        </Command.Group>
        {stations.length > 0 && (
          <Command.Group heading="Stations" className="jump__group">
            {stations.map((s) => (
              <Command.Item key={s.station_id} value={`station ${s.station_name}`} onSelect={() => go(stationLink(s))} className="jump__item">
                {s.station_name}
                <span className="jump__meta number">{s.free_bikes} free</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  )
}
