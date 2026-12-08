// Example questions shown as chips on an empty conversation: the first three of the site's list,
// plus random picks from the rest.
export function pickExamples(questions, count = 4) {
  const always = questions.slice(0, 3)
  const shuffled = questions.slice(3).sort(() => Math.random() - 0.5)
  return [...always, ...shuffled].slice(0, count)
}
