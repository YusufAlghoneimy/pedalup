import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { jwtDecode } from 'jwt-decode'
import client, { TOKEN_KEY } from '../api/client.js'

const AuthContext = createContext(null)

// Reads the user from a JWT ({ sub, role, exp }). Expired or broken token = logged out.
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
  if (!user) localStorage.removeItem(TOKEN_KEY)
  return user
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  // POST /api/auth/login -> { token, user }. Throws on error so the page can show it.
  const login = useCallback(async (email, password) => {
    const { data } = await client.post('/auth/login', { email, password })
    localStorage.setItem(TOKEN_KEY, data.token)
    const next = userFromToken(data.token)
    setUser(next)
    return next
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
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
