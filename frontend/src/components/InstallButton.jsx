import { useSyncExternalStore } from 'react'
import { canInstall, install, subscribe } from '../pwa/installPrompt.js'

// Task 8 (PWA): "Install app". It sits in the sidebar footer and under the login ticket,
// and shows only when the browser says the app can be installed (pwa/installPrompt.js).
// The browser only says so in a build (npm run build, then npm run preview) or on the
// deployed https site, never in npm run dev.
export default function InstallButton({ className = '' }) {
  const available = useSyncExternalStore(subscribe, canInstall, () => false)
  if (!available) return null
  return (
    <button type="button" className={`button button--highlight install-button ${className}`.trim()} onClick={install}>
      Install app
    </button>
  )
}
