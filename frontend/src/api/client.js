import axios from 'axios'

export const TOKEN_KEY = 'pedalup_token'
export const EMAIL_KEY = 'pedalup_email' // shown in the sidebar, never used for security

// One Axios instance for the whole app. The API address comes from .env
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach "Authorization: Bearer <token>" to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401: clear the token and go to /login.
// A 401 from the login request itself is a wrong password, so it is left for the Login page.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isLoginCall = error.config?.url?.includes('/auth/login')
    if (status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(EMAIL_KEY)
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

// Turns any API error into one readable sentence for the UI
export function errorMessage(error) {
  if (!error.response) return 'No connection to the server. Check your internet and try again.'
  return error.response.data?.error || `Request failed (${error.response.status})`
}

export default client
