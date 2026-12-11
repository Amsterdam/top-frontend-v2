/**
 * A puntentelling's form values kept on the device until the backend has saved them, so a
 * failed save (no signal), going back or the app restarting doesn't lose what was filled in.
 * Only the user's own input is kept: nothing is sent by itself, and the query cache is left
 * alone. The user picks it up again (or throws it away) when reopening the puntentelling.
 */

const PREFIX = "top-puntentelling-concept:"
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export type PuntentellingDraft = {
  /** ISO timestamp of the last change. */
  savedAt: string
  values: GebruikersinvoerFormValues
}

/** The draft of a saved puntentelling, or of a new one for the address (no id). */
export const draftKey = (bagId: string, puntentellingId?: number) =>
  `${PREFIX}${bagId}:${puntentellingId ?? "nieuw"}`

const isDraft = (value: unknown): value is PuntentellingDraft =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as PuntentellingDraft).savedAt === "string" &&
  typeof (value as PuntentellingDraft).values === "object" &&
  (value as PuntentellingDraft).values !== null

const isExpired = ({ savedAt }: PuntentellingDraft, now = Date.now()) =>
  !(now - new Date(savedAt).getTime() < MAX_AGE_MS)

/** The key's draft; none when there is none, it can't be read or it's expired (then removed). */
export function readDraft(key: string): PuntentellingDraft | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null

    const draft: unknown = JSON.parse(raw)
    if (isDraft(draft) && !isExpired(draft)) return draft
  } catch {
    // Unreadable (storage blocked, invalid JSON): treated as none, and removed below.
  }
  removeDraft(key)
  return null
}

/** Whether it was stored: storage can be full or blocked (e.g. private browsing). */
export function writeDraft(
  key: string,
  values: GebruikersinvoerFormValues,
): boolean {
  try {
    const draft: PuntentellingDraft = {
      savedAt: new Date().toISOString(),
      values,
    }
    window.localStorage.setItem(key, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function removeDraft(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to remove if storage can't be reached.
  }
}

const draftKeys = () => {
  try {
    return Object.keys(window.localStorage).filter((key) =>
      key.startsWith(PREFIX),
    )
  } catch {
    return []
  }
}

/** The address's drafts, newest first: undefined puntentellingId for a new puntentelling. */
export function listDrafts(bagId: string) {
  const prefix = `${PREFIX}${bagId}:`
  return draftKeys()
    .filter((key) => key.startsWith(prefix))
    .flatMap((key) => {
      const draft = readDraft(key)
      if (!draft) return []

      const id = key.slice(prefix.length)
      return [
        {
          puntentellingId: id === "nieuw" ? undefined : Number(id),
          savedAt: draft.savedAt,
        },
      ]
    })
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

/** On logout: nothing of the puntentellingen stays behind on a shared device. */
export function removeAllDrafts() {
  draftKeys().forEach(removeDraft)
}
