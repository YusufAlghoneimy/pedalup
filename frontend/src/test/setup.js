// Runs before every test file (see "test" in vite.config.js)
import '@testing-library/jest-dom/vitest' // adds checks like toBeInTheDocument()
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Start each test with an empty page and empty storage
afterEach(() => {
  cleanup()
  localStorage.clear()
})

// jsdom has no pictures, so it cannot make a link to one (the icons are drawn into pictures)
URL.createObjectURL = () => 'blob:picture'
URL.revokeObjectURL = () => {}
