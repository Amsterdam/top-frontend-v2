const SENTENCE_END = /[.!?]\s*$/

/** Appends dictated text to existing text, starting a new sentence when needed. */
export const appendDictation = (current: string, dictated: string) => {
  const text = dictated.trim()
  if (!text) return current
  const startsSentence = current.trim() === "" || SENTENCE_END.test(current)
  const next = startsSentence ? text[0].toUpperCase() + text.slice(1) : text
  if (current.trim() === "") return next
  return `${current.replace(/\s+$/, "")} ${next}`
}
