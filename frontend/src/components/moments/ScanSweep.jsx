import { useEffect } from 'react'
import { play } from '../../sound/sound.js'
import './moments.css'

// How long the sweep takes (keep in step with moments.css)
export const SWEEP_MS = 480

// A shop scanner's red line sweeps once over the camera picture with a beep, when a
// QR code is read (Unlock). Place it inside a position: relative box.
export default function ScanSweep() {
  useEffect(() => play('scan'), [])
  return <span className="scan-sweep" aria-hidden="true" />
}
