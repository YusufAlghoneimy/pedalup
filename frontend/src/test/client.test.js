import { describe, expect, it } from 'vitest'
import client, { EMAIL_KEY, TOKEN_KEY, errorMessage } from '../api/client.js'

const addToken = client.interceptors.request.handlers[0].fulfilled
const onError = client.interceptors.response.handlers[0].rejected

describe('api/client.js', () => {
  it('adds "Authorization: Bearer <token>" when a token is saved', () => {
    localStorage.setItem(TOKEN_KEY, 'abc')
    const config = addToken({ headers: {} })
    expect(config.headers.Authorization).toBe('Bearer abc')
  })

  it('sends no Authorization header when nobody is logged in', () => {
    const config = addToken({ headers: {} })
    expect(config.headers.Authorization).toBeUndefined()
  })

  it('errorMessage gives one readable sentence for every kind of failure', () => {
    expect(errorMessage({})).toBe('No connection to the server. Check your internet and try again.')
    expect(errorMessage({ response: { status: 409, data: { error: 'Bike is in_use' } } })).toBe('Bike is in_use')
    expect(errorMessage({ response: { status: 500, data: {} } })).toBe('Request failed (500)')
  })

  it('a 401 clears the saved token, but a wrong password on login does not', async () => {
    localStorage.setItem(TOKEN_KEY, 'old')
    localStorage.setItem(EMAIL_KEY, 'rider@giu-uni.de')
    await expect(onError({ response: { status: 401 }, config: { url: '/auth/login' } })).rejects.toBeTruthy()
    expect(localStorage.getItem(TOKEN_KEY)).toBe('old')

    window.history.pushState({}, '', '/login') // so the test page does not try to navigate
    await expect(onError({ response: { status: 401 }, config: { url: '/rentals/history' } })).rejects.toBeTruthy()
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(EMAIL_KEY)).toBeNull()
  })
})
