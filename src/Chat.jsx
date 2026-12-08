import { useEffect, useMemo, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { chatUrl } from './api.js'
import { pickExamples } from './examples.js'
import { saveConversation } from './storage.js'
import { errorMessage } from './voice.js'
import ToolStatus from './ToolStatus.jsx'
import Avatar from './Avatar.jsx'

const markdownComponents = {
  a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
}

function MarkdownText({ text }) {
  return (
    <div className="prose">
      <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {text}
      </Markdown>
    </div>
  )
}

function isToolPart(part) {
  return part.type === 'dynamic-tool' || part.type.startsWith('tool-')
}

function hasVisibleContent(message) {
  return message.parts.some(
    (p) => (p.type === 'text' && p.text.trim()) || isToolPart(p),
  )
}

// A stopped or interrupted turn can leave tool calls with no result. The server is
// stateless and rebuilds the model history from what we send, so drop those
// dangling calls (and any assistant message left empty) before sending.
function completedHistory(messages) {
  return messages
    .map((m) =>
      m.role === 'assistant'
        ? {
            ...m,
            parts: m.parts.filter(
              (p) => !isToolPart(p) || p.state === 'output-available' || p.state === 'output-error',
            ),
          }
        : m,
    )
    .filter((m) => m.role !== 'assistant' || m.parts.some((p) => p.type !== 'step-start'))
}

function AssistantParts({ message, persona, active }) {
  return message.parts.map((part, i) => {
    const key = `${message.id}-${i}`
    if (part.type === 'text') {
      return part.text ? <MarkdownText key={key} text={part.text} /> : null
    }
    if (part.type === 'reasoning') {
      if (!part.text?.trim()) return null
      return (
        <details key={key} className="reasoning">
          <summary>{persona.name} pauses to think</summary>
          <div className="reasoning__text">{part.text}</div>
        </details>
      )
    }
    if (isToolPart(part)) {
      return <ToolStatus key={part.toolCallId || key} part={part} persona={persona} active={active} />
    }
    return null // step-start, data-*, sources, files: not shown
  })
}

function userText(message) {
  return message.parts
    .filter((p) => p.type === 'text')
    .map((p) => p.text)
    .join('\n')
}

export default function Chat({ persona, chatId, initialMessages, examples: allExamples, onMessages }) {
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: chatUrl(persona.id),
        prepareSendMessagesRequest: ({ id, messages, body, trigger, messageId }) => ({
          body: { ...body, id, messages: completedHistory(messages), trigger, messageId },
        }),
      }),
    [persona.id],
  )
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    throttle: 40,
  })
  const [input, setInput] = useState('')
  const examples = useMemo(() => pickExamples(allExamples, 4), [allExamples])
  const logRef = useRef(null)
  const inputRef = useRef(null)
  const stickToBottom = useRef(true)

  const busy = status === 'submitted' || status === 'streaming'
  const last = messages[messages.length - 1]
  const waiting = busy && (last?.role !== 'assistant' || !hasVisibleContent(last))

  // Persist the conversation (greeting excluded: it is client-only).
  useEffect(() => {
    saveConversation({ personaId: persona.id, chatId, messages })
    onMessages?.(messages)
  }, [persona.id, chatId, messages, onMessages])

  // Follow the stream if the reader is already at the bottom.
  useEffect(() => {
    const el = logRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [messages, status])

  const onScroll = () => {
    const el = logRef.current
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  // Grow the textarea with its content, up to a limit set in CSS.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    // scrollHeight excludes borders; add them back so one line doesn't overflow.
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [input])

  const send = (text) => {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    stickToBottom.current = true
    sendMessage({ text: trimmed })
    setInput('')
  }

  const onSubmit = (e) => {
    e.preventDefault()
    send(input)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(input)
    }
  }

  return (
    <>
      <div
        className="log"
        ref={logRef}
        onScroll={onScroll}
        role="log"
        aria-label={`Conversation with ${persona.name}`}
        aria-busy={busy}
      >
        <div className="log__inner">
          <div className="msg msg--assistant">
            <Avatar persona={persona} />
            <div className="bubble bubble--assistant">
              <MarkdownText text={persona.greeting || `Ask, and ${persona.name} will answer.`} />
            </div>
          </div>

          {messages.length === 0 && (
            <div className="examples">
              <p className="examples__label" id="examples-label">
                Not sure where to begin? Try one of these:
              </p>
              <ul className="examples__list" aria-labelledby="examples-label">
                {examples.map((q) => (
                  <li key={q}>
                    <button type="button" className="chip" onClick={() => send(q)}>
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="msg msg--user">
                <div className="bubble bubble--user">
                  <span className="visually-hidden">You: </span>
                  {userText(m)}
                </div>
              </div>
            ) : m.role === 'assistant' && hasVisibleContent(m) ? (
              <div key={m.id} className="msg msg--assistant">
                <Avatar persona={persona} />
                <div className="bubble bubble--assistant">
                  <span className="visually-hidden">{persona.name}: </span>
                  <AssistantParts message={m} persona={persona} active={busy && m === last} />
                </div>
              </div>
            ) : null,
          )}

          {waiting && (
            <div className="msg msg--assistant">
              <Avatar persona={persona} />
              <div className="bubble bubble--assistant bubble--waiting">
                <span className="dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="waiting__text">{persona.name} considers your question…</span>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="msg msg--assistant" role="alert">
              <Avatar persona={persona} />
              <div className="bubble bubble--assistant bubble--error">
                <p>{errorMessage(persona, error)}</p>
                <button type="button" className="btn btn--small" onClick={() => regenerate()}>
                  Try again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <label htmlFor="question" className="visually-hidden">
          Your question for {persona.name}
        </label>
        <textarea
          id="question"
          ref={inputRef}
          className="composer__input"
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={`Ask ${persona.name.replace(/^The /, 'the ')} about Kulthea…`}
          aria-describedby="composer-hint"
          autoFocus
        />
        {busy ? (
          <button type="button" className="btn btn--stop" onClick={() => stop()}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn btn--send" disabled={!input.trim()}>
            Ask
          </button>
        )}
        <span id="composer-hint" className="visually-hidden">
          Press Enter to send, Shift+Enter for a new line.
        </span>
      </form>
    </>
  )
}
