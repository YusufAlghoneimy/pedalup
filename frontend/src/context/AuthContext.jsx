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
  const login = useCallback(async (email, password) => {
    const { data } = await client.post('/auth/login', { email, password })
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(EMAIL_KEY, data.user?.email || email)
    const next = { ...userFromToken(data.token), email: data.user?.email || email }
    setUser(next)
    return next
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
