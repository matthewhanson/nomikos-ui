// One persona per site. VITE_SITE picks which one this build is (see vite.config.js for the page
// title and description, which go into index.html at build time).

const IMAGES = `${import.meta.env.BASE_URL}images`

export const SITES = {
  scribe: {
    persona: {
      id: 'scribe',
      name: 'The Scribe',
      greeting:
        'Welcome to the library of Nomikos. I keep the stacks and know where most things are shelved. Ask me about the peoples, places and histories of Kulthea, and I will find what the books say.',
    },
    title: 'Nomikos',
    subtitle: 'The great library of Kulthea, and the Scribe who knows its stacks',
    image: `${IMAGES}/nomikos-library.png`,
    theme: 'library',
    examples: [
      'Who founded the College of Loremasters?',
      'Tell me about the Dream Isles',
      'What happened in the Wars of Dominion?',
      'What are the Lords of Essænce?',
      'How did Aldaron unify Emer and become Emperor?',
      'What makes Kakuda unique as an independent city-state?',
      'What is Trystrium and why is it prized for weapons?',
      'How do the three Realms of magic differ?',
      'Who are the Navigators, and how do they travel?',
      'Describe the trade city of Lethys',
      'What are Fell Beasts, and can they be tamed?',
      'How do Bloodstones work?',
      "What are Eissa's Tears?",
      'How do the Nomari live beneath the earth?',
    ],
  },
  andraax: {
    persona: {
      id: 'andraax',
      name: 'Andraax',
      greeting:
        'So, another seeker finds the way to me. I have walked Kulthea longer than most kingdoms have stood, and I remember more than I will tell. Ask, and perhaps I shall answer. Some secrets, though, are better glimpsed sidelong than seen whole.',
    },
    title: 'Ask Andraax',
    subtitle: 'Loremaster, Loari elf, older than the Third Era. Knows much; says less.',
    image: `${IMAGES}/andraax-library.png`,
    theme: 'andraax',
    examples: [
      'Who are you, really?',
      'What do you remember of the founding of the College?',
      'Tell me of the Wars of Dominion',
      'What became of the Lords of Essænce?',
      'What is the Shadowstone?',
      'Who are the Dragonlords?',
      'What lies beyond the Great Barrier?',
      'Have you ever been to the Dream Isles?',
      'What do you know of the Jerak Ahrenreth?',
      'Which of the Navigators do you trust?',
      'What is the oldest thing you remember?',
    ],
  },
}

export const SITE_ID = import.meta.env.VITE_SITE || 'scribe'
export const SITE = SITES[SITE_ID] || SITES.scribe
