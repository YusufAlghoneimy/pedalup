// Temporary page body. Each task replaces its page with the real one.
export default function Placeholder({ title, story, api, task }) {
  return (
    <section className="card placeholder">
      <p className="eyebrow">{story} · {task}</p>
      <h1>{title}</h1>
      <p className="muted">This page is still to be built. It will use {api}.</p>
    </section>
  )
}
