// Text that changes between a few fixed wordings ("Save changes" / "Saving…") without
// changing size. Every wording sits in the same spot and only the current one shows, so
// the button or heading keeps the width of the longest one and nothing around it jumps.
//   <SteadyText options={['Refresh', 'Refreshing…']} show={busy ? 1 : 0} />
export default function SteadyText({ options, show = 0 }) {
  return (
    <span className="steady-text">
      {options.map((text, index) => (
        <span key={index} className={index === show ? '' : 'steady-text__off'} aria-hidden={index !== show}>
          {text}
        </span>
      ))}
    </span>
  )
}
