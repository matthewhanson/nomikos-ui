#!/usr/bin/env node
// A tiny stand-in for the Nomikos API, for local UI work. Node built-ins only.
//
//   node scripts/mock-server.mjs            # listens on http://localhost:8787
//   PORT=9000 node scripts/mock-server.mjs
//
// GET  /api/personas           persona list
// POST /api/chat?persona=<id>  AI SDK v7 UI message stream (SSE): one search_lore
//                              tool call, then a short streamed text reply.
// Include "429", "500" or "midstream" in your question to test error handling.

import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'

const PORT = Number(process.env.PORT) || 8787

const PERSONAS = {
  personas: [
    {
      id: 'andraax',
      name: 'Andraax',
      tagline: 'Ancient Loari elf and co-founder of the College of Loremasters. (mock)',
      greeting: 'Ah, a visitor. I am Andraax. This is the mock server, but ask anyway.',
    },
    {
      id: 'scribe',
      name: 'The Scribe',
      tagline: 'A plain-spoken librarian of the Nomikos library. (mock)',
      greeting: 'Welcome to Nomikos (mock server). What would you like to look up?',
    },
  ],
  default: 'scribe',
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

// Headers the AI SDK sends with its own UI message stream responses.
const STREAM_HEADERS = {
  'content-type': 'text/event-stream',
  'cache-control': 'no-cache',
  connection: 'keep-alive',
  'x-vercel-ai-ui-message-stream': 'v1',
  'x-accel-buffering': 'no',
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function lastUserText(body) {
  const messages = Array.isArray(body?.messages) ? body.messages : []
  const user = [...messages].reverse().find((m) => m.role === 'user')
  return (user?.parts || [])
    .filter((p) => p.type === 'text')
    .map((p) => p.text)
    .join(' ')
    .trim()
}

function reply(personaId, question, turns) {
  const intro =
    personaId === 'andraax'
      ? 'Hmm. I remember something of this, though memory is a winding stair.'
      : 'Here is what the stacks say.'
  return [
    `${intro}\n\n`,
    `You asked: **${question || '(nothing)'}**. `,
    'This is a *mock* answer from `scripts/mock-server.mjs`, ',
    `and this conversation has ${turns} message${turns === 1 ? '' : 's'} so far.\n\n`,
    '- The tool call above should show as a status line.\n',
    '- Click it to see the input and the source paths.\n',
  ]
}

async function streamChat(req, res, url, body) {
  const persona = url.searchParams.get('persona') || 'scribe'
  const question = lastUserText(body)
  const turns = Array.isArray(body?.messages) ? body.messages.length : 0

  if (/\b429\b/.test(question)) {
    res.writeHead(429, { ...CORS, 'content-type': 'application/json' })
    return res.end(JSON.stringify({ detail: 'Too many requests (mock)' }))
  }
  if (/\b500\b/.test(question)) {
    res.writeHead(500, { ...CORS, 'content-type': 'application/json' })
    return res.end(JSON.stringify({ detail: 'Internal error (mock)' }))
  }

  res.writeHead(200, { ...CORS, ...STREAM_HEADERS })
  let closed = false
  res.on('close', () => {
    closed = true
  })
  const send = async (chunk, delay = 60) => {
    if (closed) return
    res.write(`data: ${typeof chunk === 'string' ? chunk : JSON.stringify(chunk)}\n\n`)
    await sleep(delay)
  }

  const messageId = `msg_${randomUUID()}`
  const toolCallId = `call_${randomUUID().slice(0, 12)}`
  const textId = `text_${randomUUID().slice(0, 12)}`
  const query = question.slice(0, 60) || 'Kulthea'
  const input = { query, limit: 3 }
  const inputJson = JSON.stringify(input)

  // Same chunk order as pydantic_ai's VercelAIAdapter: one step for the tool
  // call (its result arrives before finish-step), a second step for the text.
  await send({ type: 'start', messageId })
  await send({ type: 'start-step' })
  await send({ type: 'tool-input-start', toolCallId, toolName: 'search_lore' })
  const half = Math.floor(inputJson.length / 2)
  await send({ type: 'tool-input-delta', toolCallId, inputTextDelta: inputJson.slice(0, half) })
  await send({ type: 'tool-input-delta', toolCallId, inputTextDelta: inputJson.slice(half) })
  await send({ type: 'tool-input-available', toolCallId, toolName: 'search_lore', input }, 900)
  await send({
    type: 'tool-output-available',
    toolCallId,
    output: {
      results: [
        {
          id: 'mock-1',
          path: 'knowledge/organizations/loremasters.md',
          heading: 'The College of Loremasters',
          score: 0.82,
          text: 'Mock passage text (not real lore).',
        },
        {
          id: 'mock-2',
          path: 'knowledge/places/nomikos.md',
          heading: 'Nomikos Library',
          score: 0.77,
          text: 'Mock passage text (not real lore).',
        },
      ],
    },
  })
  await send({ type: 'finish-step' })
  await send({ type: 'start-step' })
  await send({ type: 'text-start', id: textId })
  for (const piece of reply(persona, question, turns)) {
    for (const word of piece.split(/(?<= )/)) {
      await send({ type: 'text-delta', id: textId, delta: word }, 35)
    }
  }
  if (/midstream/i.test(question)) {
    await send({ type: 'error', errorText: 'Mock failure part-way through the answer.' })
    await send('[DONE]')
    return res.end()
  }
  await send({ type: 'text-end', id: textId })
  await send({ type: 'finish-step' })
  await send({ type: 'message-metadata', messageMetadata: { mock: true } })
  await send({ type: 'finish', finishReason: 'stop' })
  await send('[DONE]', 0)
  res.end()
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (c) => (data += c))
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'))
      } catch {
        resolve({})
      }
    })
  })
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  console.log(`${req.method} ${url.pathname}${url.search}`)

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS)
    return res.end()
  }
  if (req.method === 'GET' && url.pathname === '/api/personas') {
    res.writeHead(200, { ...CORS, 'content-type': 'application/json' })
    return res.end(JSON.stringify(PERSONAS))
  }
  if (req.method === 'POST' && url.pathname === '/api/chat') {
    const body = await readJson(req)
    return streamChat(req, res, url, body)
  }
  res.writeHead(404, { ...CORS, 'content-type': 'application/json' })
  res.end(JSON.stringify({ detail: 'Not found' }))
})

server.listen(PORT, () => {
  console.log(`Nomikos mock API on http://localhost:${PORT}`)
})
