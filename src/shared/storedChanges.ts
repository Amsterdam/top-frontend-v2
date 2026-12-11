/**
 * A puntentelling's form values kept on the device until the backend has saved them, so a
 * failed save (no signal), going back or the app restarting doesn't lose what was filled in.
 * Only the user's own input is kept: nothing is sent by itself, and the query cache is left
 * alone. The user picks it up again (or throws it away) when reopening the puntentelling.
 */

const PREFIX = "top-puntentelling-wijzigingen:"
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export type StoredChanges = {
  /** ISO timestamp of the last change. */
  savedAt: string
  values: GebruikersinvoerFormValues
}

/** The stored changes of a saved puntentelling, or of a new one for the address (no id). */
export const storedChangesKey = (bagId: string, puntentellingId?: number) =>
  `${PREFIX}${bagId}:${puntentellingId ?? "nieuw"}`

const isStoredChanges = (value: unknown): value is StoredChanges =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as StoredChanges).savedAt === "string" &&
  typeof (value as StoredChanges).values === "object" &&
  (value as StoredChanges).values !== null

const isExpired = ({ savedAt }: StoredChanges, now = Date.now()) =>
  !(now - new Date(savedAt).getTime() < MAX_AGE_MS)

/** The key's stored changes; none when there is none, it can't be read or it's expired (then removed). */
export function readStoredChanges(key: string): StoredChanges | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null

    const stored: unknown = JSON.parse(raw)
    if (isStoredChanges(stored) && !isExpired(stored)) return stored
  } catch {
    // Unreadable (storage blocked, invalid JSON): treated as none, and removed below.
  }
  removeStoredChanges(key)
  return null
}

/** Whether it was stored: storage can be full or blocked (e.g. private browsing). */
export function storeChanges(
  key: string,
  values: GebruikersinvoerFormValues,
): boolean {
  try {
    const stored: StoredChanges = {
      savedAt: new Date().toISOString(),
      values,
    }
    window.localStorage.setItem(key, JSON.stringify(stored))
    return true
  } catch {
    return false
  }
}

export function removeStoredChanges(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to remove if storage can't be reached.
  }
}

const storedChangesKeys = () => {
  try {
    return Object.keys(window.localStorage).filter((key) =>
      key.startsWith(PREFIX),
    )
  } catch {
    return []
  }
}

/** The address's stored changes, newest first: undefined puntentellingId for a new puntentelling. */
export function listStoredChanges(bagId: string) {
  const prefix = `${PREFIX}${bagId}:`
  return storedChangesKeys()
    .filter((key) => key.startsWith(prefix))
    .flatMap((key) => {
      const stored = readStoredChanges(key)
      if (!stored) return []

      const id = key.slice(prefix.length)
      return [
        {
          puntentellingId: id === "nieuw" ? undefined : Number(id),
          savedAt: stored.savedAt,
        },
      ]
    })
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

/** On logout: nothing of the puntentellingen stays behind on a shared device. */
export function removeAllStoredChanges() {
  storedChangesKeys().forEach(removeStoredChanges)
}
