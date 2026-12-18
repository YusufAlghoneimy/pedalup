import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { EMAIL_KEY, TOKEN_KEY } from '../api/client.js'
import ProtectedRoute from '../components/ProtectedRoute.jsx'
import Sidebar from '../components/Sidebar.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { fakeToken } from './helpers.js'

// A tiny app with one rider page and one admin page, guarded like App.jsx
function renderAt(path) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/stations" element={<p>Stations page</p>} />
          </Route>
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin/stats" element={<p>Admin overview</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('logging in and page guards', () => {
  it('sends a visitor with no token to the login page', () => {
    renderAt('/stations')
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('treats an expired token as logged out and forgets it', () => {
    localStorage.setItem(TOKEN_KEY, fakeToken({ minutesLeft: -5 }))
    localStorage.setItem(EMAIL_KEY, 'rider@giu-uni.de')
    renderAt('/stations')
    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('lets a rider open rider pages', () => {
    localStorage.setItem(TOKEN_KEY, fakeToken({ role: 'rider' }))
    renderAt('/stations')
    expect(screen.getByText('Stations page')).toBeInTheDocument()
  })

  it('sends a rider who opens an admin page back to stations', () => {
    localStorage.setItem(TOKEN_KEY, fakeToken({ role: 'rider' }))
    renderAt('/admin/stats')
    expect(screen.getByText('Stations page')).toBeInTheDocument()
  })

  it('lets an admin open admin pages', () => {
    localStorage.setItem(TOKEN_KEY, fakeToken({ role: 'admin' }))
    renderAt('/admin/stats')
    expect(screen.getByText('Admin overview')).toBeInTheDocument()
  })
})

describe('Sidebar', () => {
  function renderSidebar(role) {
    localStorage.setItem(TOKEN_KEY, fakeToken({ role }))
    localStorage.setItem(EMAIL_KEY, `${role}@giu-uni.de`)
    return render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Sidebar />
        </MemoryRouter>
      </AuthProvider>,
    )
  }

  it('shows riders their pages on the red sidebar', () => {
    const { container } = renderSidebar('rider')
    expect(screen.getByRole('link', { name: 'Unlock a bike' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Overview' })).toBeNull()
    expect(container.querySelector('.sidebar')).not.toHaveClass('sidebar--admin')
  })

  it('shows admins their pages on the ink sidebar', () => {
    const { container } = renderSidebar('admin')
    expect(screen.getByRole('link', { name: 'Overview' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Unlock a bike' })).toBeNull()
    expect(container.querySelector('.sidebar')).toHaveClass('sidebar--admin')
  })
})
