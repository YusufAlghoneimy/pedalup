import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="card">
      <h1>Page not found</h1>
      <p className="muted">
        <Link to="/">Back to the start</Link>
      </p>
    </section>
  )
}
