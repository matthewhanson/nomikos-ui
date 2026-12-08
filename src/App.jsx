import { useCallback, useEffect, useState } from 'react'
import { fetchPersonas } from './api.js'
import { loadConversation, newChatId, saveConversation } from './storage.js'
import { SITE } from './site.js'
import Chat from './Chat.jsx'

// The persona's name and greeting come from the API when it answers, so they can change without a
// rebuild; the built-in copy covers the first paint and an unreachable API.
function usePersona() {
  const [persona, setPersona] = useState(SITE.persona)
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    fetchPersonas({ signal: controller.signal })
      .then((data) => {
        const live = data.personas.find((p) => p.id === SITE.persona.id)
        if (live) setPersona({ ...SITE.persona, ...live })
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])
  return persona
}

function freshConversation() {
  return { personaId: SITE.persona.id, chatId: newChatId(), messages: [] }
}

export default function App() {
  const persona = usePersona()
  const [conversation, setConversation] = useState(() => {
    const saved = loadConversation()
    return saved?.personaId === SITE.persona.id ? saved : freshConversation()
  })

  // Chat reports its messages so the header knows whether there is anything to start over from.
  const onMessages = useCallback(
    (messages) =>
      setConversation((c) => (c.messages.length === messages.length ? c : { ...c, messages })),
    [],
  )

  const startOver = () => {
    const next = freshConversation()
    saveConversation(next)
    setConversation(next)
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="brand">
          <img src={SITE.image} alt="" width="40" height="40" />
          <span className="brand__text">
            <span className="brand__title">{SITE.title}</span>
            <span className="brand__subtitle">{SITE.subtitle}</span>
          </span>
        </div>
        {conversation.messages.length > 0 && (
          <div className="topbar__actions">
            <button type="button" className="btn btn--ghost" onClick={startOver}>
              New conversation
            </button>
          </div>
        )}
      </header>

      <main className="chat" id="main">
        <Chat
          key={conversation.chatId}
          persona={persona}
          chatId={conversation.chatId}
          initialMessages={conversation.messages}
          examples={SITE.examples}
          onMessages={onMessages}
        />
      </main>

      <footer className="footer">
        <p>
          Answers are AI-generated from Shadow World sourcebooks and may contain errors.{' '}
          <a href="https://vroomfogle.com">vroomfogle.com</a>
        </p>
      </footer>
    </div>
  )
}
