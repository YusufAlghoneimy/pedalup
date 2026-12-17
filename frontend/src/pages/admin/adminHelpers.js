// Small helpers shared by the admin pages (Task 7).
import { bikeCode } from '../../components/map/campus.js'

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']

// numberWord(2) -> "two", numberWord(12) -> "12"
export function numberWord(n) {
  return n < WORDS.length ? WORDS[n].toLowerCase() : String(n)
}

// countWords(2, 'station') -> "Two stations", countWords(12, 'bike') -> "12 bikes"
export function countWords(n, noun) {
  const number = n < WORDS.length ? WORDS[n] : String(n)
  return `${number} ${n === 1 ? noun : `${noun}s`}`
}

export const WORKSHOP = ['maintenance', 'out_of_service']

// Where a bike is, in words: its station, or "Not at a station"
export function bikePlace(bike, stationsById) {
  if (bike.station_id) return stationsById.get(bike.station_id)?.station_name ?? 'A station'
  return 'Not at a station'
}

// What a report is about: "B003" or "Library Plaza"
export function reportAbout(report) {
  if (report.bike_id) return bikeCode(report.bike_id)
  return report.station_name ?? 'A station'
}

// "10:22 PM" for today, "Tue 15 Dec, 10:22 PM" for older times
export function shortTime(value) {
  if (!value) return ''
  const date = new Date(value)
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`
}
