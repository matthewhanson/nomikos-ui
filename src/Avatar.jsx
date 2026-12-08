// A wax-seal style monogram for a persona.
export default function Avatar({ persona, size = 'small' }) {
  const name = (persona?.name || '?').replace(/^the\s+/i, '')
  return (
    <span className={`avatar avatar--${size} avatar--${persona?.id || 'other'}`} aria-hidden="true">
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
