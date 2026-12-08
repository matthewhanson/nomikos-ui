import { SITE_ID } from './site.js'

// The current conversation lives in sessionStorage so a reload keeps it.
const KEY = `${SITE_ID}:conversation:v1`

export function loadConversation() {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (typeof data?.personaId !== 'string' || typeof data?.chatId !== 'string') return null
    return {
      personaId: data.personaId,
      chatId: data.chatId,
      messages: Array.isArray(data.messages) ? data.messages : [],
    }
  } catch {
    return null
  }
}

export function saveConversation(conversation) {
  try {
    if (conversation) sessionStorage.setItem(KEY, JSON.stringify(conversation))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage full or unavailable (private mode): the chat still works, it just won't survive a reload.
  }
}

export function newChatId() {
  return globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
