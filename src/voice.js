// In-character wording: tool status lines and error messages, per persona.

const q = (s) => (s ? `“${s}”` : 'the matter')

function yearRange(input, { from, to, onward, until, all }) {
  const start = input?.start_year
  const end = input?.end_year
  if (start != null && end != null) return `${from} ${start} ${to} ${end}`
  if (start != null) return `${onward} ${start}`
  if (end != null) return `${until} ${end}`
  return all
}

const VOICES = {
  andraax: {
    search_lore: {
      running: (i) => `Andraax searches his memory of ${q(i?.query)}…`,
      done: (i) => `Andraax searched his memory of ${q(i?.query)}`,
    },
    read_section: {
      running: (i) => `Andraax recalls the passage ${q(i?.id)}…`,
      done: (i) => `Andraax recalled the passage ${q(i?.id)}`,
    },
    lookup_name: {
      running: (i) => `Andraax turns the name ${q(i?.name)} over in his mind…`,
      done: (i) => `Andraax remembered the name ${q(i?.name)}`,
    },
    timeline: {
      running: (i) =>
        `Andraax looks back across the ages ${yearRange(i, { from: 'from', to: 'to', onward: 'from', until: 'up to', all: 'of Kulthea' })}…`,
      done: (i) =>
        `Andraax looked back across the ages ${yearRange(i, { from: 'from', to: 'to', onward: 'from', until: 'up to', all: 'of Kulthea' })}`,
    },
  },
  scribe: {
    search_lore: {
      running: (i) => `The Scribe searches the stacks for ${q(i?.query)}…`,
      done: (i) => `The Scribe searched the stacks for ${q(i?.query)}`,
    },
    read_section: {
      running: (i) => `The Scribe takes down the volume ${q(i?.id)}…`,
      done: (i) => `The Scribe read the volume ${q(i?.id)}`,
    },
    lookup_name: {
      running: (i) => `The Scribe checks the index of names for ${q(i?.name)}…`,
      done: (i) => `The Scribe checked the index of names for ${q(i?.name)}`,
    },
    timeline: {
      running: (i) =>
        `The Scribe consults the chronology ${yearRange(i, { from: 'from', to: 'to', onward: 'from', until: 'up to', all: 'of all the ages' })}…`,
      done: (i) =>
        `The Scribe consulted the chronology ${yearRange(i, { from: 'from', to: 'to', onward: 'from', until: 'up to', all: 'of all the ages' })}`,
    },
  },
}

function genericVoice(name, toolName) {
  const who = name || 'The librarian'
  const what = {
    search_lore: (i) => `the archive for ${q(i?.query)}`,
    read_section: (i) => `the passage ${q(i?.id)}`,
    lookup_name: (i) => `the name ${q(i?.name)}`,
    timeline: () => 'the chronology',
  }[toolName] || (() => 'the archive')
  return {
    running: (i) => `${who} consults ${what(i)}…`,
    done: (i) => `${who} consulted ${what(i)}`,
  }
}

export function toolLine(persona, toolName, input, state) {
  const voice = VOICES[persona?.id]?.[toolName] || genericVoice(persona?.name, toolName)
  const running = state === 'input-streaming' || state === 'input-available'
  try {
    return running ? voice.running(input) : voice.done(input)
  } catch {
    return `${persona?.name || 'The librarian'} consults the archive`
  }
}

const ERRORS = {
  andraax: {
    rate: 'Patience. Even I must pause between questions, and many are asking at once. Wait a little, then ask again.',
    server:
      'The Flows of Essænce run turbulent tonight and my thoughts scatter. Something has gone wrong in the library itself. Try again shortly.',
    network:
      'Mist lies between us; your words did not reach me. Check your connection to the world, then try again.',
    other: 'My thread of thought has snapped. Ask again, and I will try once more.',
  },
  scribe: {
    rate: 'The reading room is crowded just now and I can only fetch so many books at once. Please wait a moment and try again.',
    server:
      'Something has gone amiss in the archive. The fault is ours, not yours. Please try again in a little while.',
    network:
      'I could not reach the library. Please check your internet connection and try again.',
    other: 'I lost my place in the stacks. Please try again.',
  },
}

export function errorKind(error) {
  const status = error?.statusCode ?? error?.status
  if (status === 429) return 'rate'
  if (typeof status === 'number' && status >= 500) return 'server'
  const msg = String(error?.message || '').toLowerCase()
  if (error instanceof TypeError || /failed to fetch|network|load failed|fetch failed/.test(msg)) {
    return 'network'
  }
  return 'other'
}

export function errorMessage(persona, error) {
  const table = ERRORS[persona?.id] || ERRORS.scribe
  return table[errorKind(error)]
}
