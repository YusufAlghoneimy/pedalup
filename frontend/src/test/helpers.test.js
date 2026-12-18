import { describe, expect, it } from 'vitest'
import { bikeCode, stationLevel, toLngLat } from '../components/map/campus.js'
import { countWords, numberWord } from '../pages/admin/adminHelpers.js'
import { isGiuEmail, loginMessage } from '../pages/authHelpers.js'

describe('small helpers', () => {
  it('bikeCode writes the code printed on the bike', () => {
    expect(bikeCode(6)).toBe('B006')
    expect(bikeCode(123)).toBe('B123')
  })

  it('stationLevel says empty, low or ok from free_bikes', () => {
    expect(stationLevel({ free_bikes: 0 })).toBe('empty')
    expect(stationLevel({ free_bikes: 1 })).toBe('low')
    expect(stationLevel({ free_bikes: '4' })).toBe('ok') // PostgreSQL counts arrive as text
  })

  it('toLngLat turns a row into [lng, lat] and refuses missing spots', () => {
    expect(toLngLat({ latitude: '30.0012', longitude: '31.699' })).toEqual([31.699, 30.0012])
    expect(toLngLat({ latitude: null, longitude: 31.7 })).toBeNull()
  })

  it('numberWord and countWords write small numbers as words', () => {
    expect(numberWord(2)).toBe('two')
    expect(numberWord(12)).toBe('12')
    expect(countWords(1, 'station')).toBe('One station')
    expect(countWords(0, 'bike')).toBe('No bikes')
    expect(countWords(14, 'dock')).toBe('14 docks')
  })

  it('isGiuEmail accepts only GIU addresses, like the API', () => {
    expect(isGiuEmail('rider@giu-uni.de')).toBe(true)
    expect(isGiuEmail('rider@student.giu-uni.de')).toBe(true)
    expect(isGiuEmail('rider@gmail.com')).toBe(false)
  })

  it('loginMessage explains a locked account with the time it opens again', () => {
    const err = { response: { status: 403, data: { error: 'Account locked until 2026-12-18T10:30:00.000Z' } } }
    expect(loginMessage(err)).toMatch(/^Too many wrong passwords\. You can log in again at /)
  })
})
