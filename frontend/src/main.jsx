// Catches the browser's install offer before anything else runs (Task 8, PWA)
import './pwa/installPrompt.js'
import './motion/motionPref.js' // sets html[data-motion] before anything draws
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import App from './App.jsx'
import { loadSounds } from './sound/sound.js'
import { startInkBursts } from './motion/inkBurst.js'
// Fonts are bundled with the app (no Google Fonts link), so they work offline
import '@fontsource/bowlby-one'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/chivo'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './motion/pageEnter.css'
import './components/InstallButton.css'

// The click, stamp and slide sounds (riders can switch them off in the sidebar)
loadSounds()
startInkBursts()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
