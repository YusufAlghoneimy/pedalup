import Placeholder from '../components/Placeholder.jsx'

export default function Unlock() {
  return <Placeholder title="Unlock a bike" story="US-006, US-007" task="Task 4" api="GET /api/bikes/scan/:qrCode, POST /api/bikes/:id/unlock" />
}
