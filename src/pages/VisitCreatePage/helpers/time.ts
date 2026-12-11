/**
 * "14:30" for a valid time of day, typed as "14:30", "1430", "14.30", "9:30" or "930"; null
 * for anything else, including hours above 23 and minutes above 59.
 */
export function parseTime(value: string | null | undefined): string | null {
  const match = /^(\d{1,2})[:.,]?(\d{2})$/.exec((value ?? "").trim())
  if (!match) return null

  const [, hours, minutes] = match
  if (Number(hours) > 23 || Number(minutes) > 59) return null

  return `${hours.padStart(2, "0")}:${minutes}`
}

/**
 * The input's value while typing: adds the ":" after the hours, since the numeric keyboard on
 * iOS has none, and turns a typed "." or "," into one. Deleting is left alone, so backspace
 * can remove the ":" again.
 */
export function formatTimeInput(value: string, previous: string): string {
  const text = value.replace(/[.,]/g, ":").replace(/:{2,}/g, ":")
  if (text.length < previous.length) return text

  // Two digits: "14" becomes "14:"; "93" can't be an hour, so it's "9:3".
  if (/^\d{2}$/.test(text)) {
    return Number(text) > 23 ? `${text[0]}:${text[1]}` : `${text}:`
  }

  // Pasted without a separator, like "1430".
  if (/^\d{3,4}$/.test(text)) return parseTime(text) ?? text

  return text
}
