import { Link, useLocation } from 'react-router-dom'
import Ticket from '../components/ticket/Ticket.jsx'
import './NotFound.css'
import Annotate from '../components/Annotate.jsx'
import EmptyScene from '../components/doodle/EmptyScene.jsx'

// A page that does not exist: a ticket for a seat that isn't there
export default function NotFound() {
  const { pathname } = useLocation()
  return (
    <section className="not-found">
      <Ticket
        className="not-found__ticket"
        stub={
          <div className="not-found__stub">
            <span className="ticket__stub-title">No such seat</span>
            <span className="not-found__path"><Annotate type="strike-through" strokeWidth={2.5} delay={600}>{pathname}</Annotate></span>
          </div>
        }
      >
        <EmptyScene scene="lost" className="not-found__scene" />
        <p className="not-found__code number">404</p>
        <h1>This page isn’t on the map</h1>
        <Link to="/" className="button">Back to the start</Link>
      </Ticket>
    </section>
  )
}
