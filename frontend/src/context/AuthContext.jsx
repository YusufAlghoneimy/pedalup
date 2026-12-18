import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { jwtDecode } from 'jwt-decode'
import client, { EMAIL_KEY, TOKEN_KEY } from '../api/client.js'

const AuthContext = createContext(null)

// Reads the user from a JWT ({ sub, role, exp }). Expired or broken token = logged out.
// The user object the app sees is { id, role, email }.
function userFromToken(token) {
  if (!token) return null
  try {
    const { sub, role, exp } = jwtDecode(token)
    if (!exp || exp * 1000 <= Date.now()) return null
    return { id: Number(sub), role }
  } catch {
    return null
  }
}

function readStoredUser() {
  const user = userFromToken(localStorage.getItem(TOKEN_KEY))
  if (!user) {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    return null
  }
  return { ...user, email: localStorage.getItem(EMAIL_KEY) || '' }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  // POST /api/auth/login -> { token, user }. Throws on error so the page can show it.
  // Saves the token but does not switch the app to "logged in" yet: call finish() for that.
  // Login and Register use this to show their "Admitted" stamp first.
  const checkLogin = useCallback(async (email, password) => {
    const { data } = await client.post('/auth/login', { email, password })
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(EMAIL_KEY, data.user?.email || email)
    const next = { ...userFromToken(data.token), email: data.user?.email || email }
    return { user: next, finish: () => setUser(next) }
  }, [])

  // Logs in straight away. Returns the user { id, role, email }.
  const login = useCallback(async (email, password) => {
    const { user: next, finish } = await checkLogin(email, password)
    finish()
    return next
  }, [checkLogin])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    // Task 8: forget this rider's saved API answers, so the next person on this phone can't see them
    window.caches?.delete('pedalup-api')
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, checkLogin, logout }), [user, login, checkLogin, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
