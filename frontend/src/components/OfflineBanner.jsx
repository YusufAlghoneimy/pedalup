import useOnline from '../hooks/useOnline.js'
import './OfflineBanner.css'

// Task 8 (PWA): an ink bar across the top of the page while there is no connection.
// The pages keep showing the last data the service worker saved.
export default function OfflineBanner() {
  const online = useOnline()
  if (online) return null
  return (
    <p className="offline-banner" role="status">
      You are offline. Showing saved data.
    </p>
  )
}
