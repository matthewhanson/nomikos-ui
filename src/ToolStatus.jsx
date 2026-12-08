import { useId, useState } from 'react'
import { toolLine } from './voice.js'

const MAX_JSON = 1500

function parseMaybeJson(value) {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

// Pull {path, heading} pairs out of a tool result, wherever they are nested
// (a list, or an object holding a list such as {results: [...]}).
function collectSources(output, depth = 0, found = []) {
  if (depth > 3 || output == null || found.length >= 50) return found
  if (Array.isArray(output)) {
    for (const item of output) collectSources(item, depth + 1, found)
  } else if (typeof output === 'object') {
    if (typeof output.path === 'string' || typeof output.heading === 'string') {
      found.push({ path: output.path, heading: output.heading })
    }
    for (const value of Object.values(output)) {
      if (value && typeof value === 'object') collectSources(value, depth + 1, found)
    }
  }
  return found
}

function truncatedJson(value) {
  let text
  try {
    text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  } catch {
    text = String(value)
  }
  if (text == null) return ''
  return text.length > MAX_JSON ? `${text.slice(0, MAX_JSON)}\n… (truncated)` : text
}

export default function ToolStatus({ part, persona, active = true }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const toolName = part.type === 'dynamic-tool' ? part.toolName : part.type.slice('tool-'.length)
  const { state, input } = part
  const pending = state === 'input-streaming' || state === 'input-available'
  const running = pending && active
  const interrupted = pending && !active // stopped, or the stream broke off
  const failed = state === 'output-error' || state === 'output-denied'
  const output = state === 'output-available' ? parseMaybeJson(part.output) : undefined
  const sources = output !== undefined ? dedupe(collectSources(output)) : []
  const line = toolLine(persona, toolName, input, interrupted ? 'interrupted' : state)

  return (
    <div
      className={`tool ${running ? 'tool--running' : ''} ${failed || interrupted ? 'tool--failed' : ''}`}
    >
      <button
        type="button"
        className="tool__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="tool__icon" aria-hidden="true">
          {running ? <span className="tool__spinner" /> : failed || interrupted ? '✕' : '❧'}
        </span>
        <span className="tool__line">
          {line}
          {state === 'output-available' && sources.length > 0 && (
            <span className="tool__count">
              {' '}
              · {sources.length} {sources.length === 1 ? 'source' : 'sources'}
            </span>
          )}
          {state === 'output-error' && <span className="tool__count"> · it went awry</span>}
          {state === 'output-denied' && <span className="tool__count"> · set aside</span>}
          {interrupted && <span className="tool__count"> · interrupted</span>}
        </span>
        <span className="tool__chevron" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div className="tool__details" id={panelId}>
          <div className="tool__label">
            Tool <code>{toolName}</code> · input
          </div>
          <pre className="tool__pre">{truncatedJson(input ?? {})}</pre>
          {state === 'output-available' &&
            (sources.length > 0 ? (
              <>
                <div className="tool__label">Sources</div>
                <ul className="tool__sources">
                  {sources.map((s, i) => (
                    <li key={i}>
                      {s.heading && <span className="tool__heading">{s.heading}</span>}
                      {s.path && <code className="tool__path">{s.path}</code>}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <div className="tool__label">Result</div>
                <pre className="tool__pre">{truncatedJson(output)}</pre>
              </>
            ))}
          {state === 'output-error' && (
            <>
              <div className="tool__label">Error</div>
              <pre className="tool__pre">{part.errorText}</pre>
            </>
          )}
          {running && <div className="tool__label">Still working…</div>}
        </div>
      )}
    </div>
  )
}

function dedupe(sources) {
  const seen = new Set()
  return sources.filter((s) => {
    const key = `${s.path ?? ''}\u0000${s.heading ?? ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
