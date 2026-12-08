// Nomikos API client: base URL, personas, and the chat endpoint.

export const API_BASE = (
  import.meta.env.VITE_NOMIKOS_URL || 'https://nomikos-api.vroomfogle.com'
).replace(/\/+$/, '')

export const chatUrl = (personaId) =>
  `${API_BASE}/api/chat?persona=${encodeURIComponent(personaId)}`

export async function fetchPersonas({ signal } = {}) {
  const res = await fetch(`${API_BASE}/api/personas`, { signal })
  if (!res.ok) throw new Error(`personas: HTTP ${res.status}`)
  const data = await res.json()
  const personas = Array.isArray(data?.personas)
    ? data.personas.filter((p) => p && typeof p.id === 'string' && p.id)
    : []
  // Drop empty fields so the site's built-in copy shows through.
  return {
    personas: personas.map((p) =>
      Object.fromEntries(Object.entries(p).filter(([, v]) => v != null && v !== '')),
    ),
  }
}
