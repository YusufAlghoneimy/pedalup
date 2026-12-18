import { errorMessage } from '../api/client.js'

// How long the "Admitted" stamp shows before the app opens (Login and Register)
export const STAMP_MS = 1300

// Same rule as the API (US-001): only @giu-uni.de e-mails, sub-domains allowed
const GIU_EMAIL = /^[^\s@]+@([a-z0-9-]+\.)*giu-uni\.de$/i
export const isGiuEmail = (email) => GIU_EMAIL.test(email.trim())
export const MIN_PASSWORD = 8

// Tells the login picture how logging in or signing up went: the station's dock lights
// flash red once when it fails, and all turn green when it works. No shaking.
export function signalAuth(ok) {
  window.dispatchEvent(new CustomEvent('pedalup:auth', { detail: { ok } }))
}

// The sentence to show when logging in fails.
// 403 means a rider typed a wrong password 5 times; the API sends the time the lock ends.
export function loginMessage(err) {
  const text = errorMessage(err)
  const lockedUntil = err.response?.status === 403 && text.match(/locked until (\S+)/i)
  if (lockedUntil) {
    const until = new Date(lockedUntil[1])
    if (!Number.isNaN(until.getTime())) {
      const time = until.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      return `Too many wrong passwords. You can log in again at ${time}.`
    }
  }
  return text
}
