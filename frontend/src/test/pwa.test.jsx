import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import InstallButton from '../components/InstallButton.jsx'
import LoadingRows from '../components/LoadingRows.jsx'
import OfflineBanner from '../components/OfflineBanner.jsx'

// jsdom lets us pretend the connection drops
function setOnline(value) {
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true })
  act(() => { window.dispatchEvent(new Event(value ? 'online' : 'offline')) })
}

afterEach(() => {
  Object.defineProperty(window.navigator, 'onLine', { value: true, configurable: true })
})

describe('OfflineBanner (Task 8)', () => {
  it('shows nothing while online', () => {
    render(<OfflineBanner />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('appears when the connection drops and goes when it is back', () => {
    render(<OfflineBanner />)
    setOnline(false)
    expect(screen.getByRole('status')).toHaveTextContent('You are offline. Showing saved data.')
    setOnline(true)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('InstallButton (Task 8)', () => {
  // What Chrome sends when the app can be installed
  function installEvent() {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = vi.fn()
    event.userChoice = Promise.resolve({ outcome: 'accepted' })
    return event
  }

  it('stays hidden until the browser says the app can be installed', () => {
    render(<InstallButton />)
    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull()
  })

  it('opens the browser install window when pressed', async () => {
    render(<InstallButton />)
    const event = installEvent()
    act(() => { window.dispatchEvent(event) })
    expect(event.defaultPrevented).toBe(true) // our button replaces the browser's own bar
    expect(screen.getByRole('button', { name: 'Install app' })).toBeInTheDocument()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Install app' })) })
    expect(event.prompt).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull()
  })

  it('catches the offer even when it comes before the button is drawn', () => {
    act(() => { window.dispatchEvent(installEvent()) }) // the browser can be faster than React
    render(<InstallButton />)
    expect(screen.getByRole('button', { name: 'Install app' })).toBeInTheDocument()
  })

  it('hides when the browser reports the app was installed', () => {
    render(<InstallButton />)
    act(() => { window.dispatchEvent(installEvent()) })
    act(() => { window.dispatchEvent(new Event('appinstalled')) })
    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull()
  })
})

describe('LoadingRows', () => {
  it('draws the placeholder rows and tells screen readers what is loading', () => {
    const { container } = render(<LoadingRows rows={3} label="Loading bikes…" />)
    expect(screen.getByRole('status', { name: 'Loading bikes…' })).toBeInTheDocument()
    expect(container.querySelectorAll('.loading-row')).toHaveLength(3)
  })
})
