/** Readable names for the payload's fields, for the backend's validation errors. */
const FIELD_LABELS: Record<string, string> = {
  energie: "Energie",
  is_eengezinswoning: "Type woning",
  vertrekken: "Vertrek",
  overige_ruimten: "Overige ruimte",
  verkeersruimten: "Verkeersruimte",
  buitenruimten: "Buitenruimte",
  parkeerruimten: "Parkeerruimte",
  huidige_huurprijs: "Huidige huurprijs",
  gebruiksoppervlakte: "Gebruiksoppervlakte",
  woz_waarde: "WOZ-waarde",
  woz_peildatum_jaar: "WOZ-peildatum",
  woonvoorziening_handicap_netto_investering:
    "Netto investering woonvoorziening",
  monument_soort: "Monument",
  ruimte_m2: "Oppervlakte",
}

/** What useApiFetch adds to the backend's JSON, rather than the backend's errors. */
const META_KEYS = new Set([
  "status",
  "status_code",
  "message",
  "title",
  "severity",
])
/** DRF's errors that aren't about one field: shown without a field name. */
const GENERAL_KEYS = new Set(["detail", "non_field_errors"])

const fieldLabel = (key: string) =>
  FIELD_LABELS[key] ??
  key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ")

/**
 * The backend's (DRF's) validation errors as "Huidige huurprijs: Een geldig getal is
 * vereist.". Errors of a list's item get its number, e.g. "Vertrek 2 – Oppervlakte: …"; the
 * empty objects DRF sends for the items without errors are skipped.
 */
export function collectFieldErrors(
  value: unknown,
  path: string[] = [],
): string[] {
  if (typeof value === "string") {
    return [path.length > 0 ? `${path.join(" – ")}: ${value}` : value]
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      typeof item === "string" || path.length === 0
        ? collectFieldErrors(item, path)
        : collectFieldErrors(item, [
            ...path.slice(0, -1),
            `${path[path.length - 1]} ${index + 1}`,
          ]),
    )
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => {
      if (path.length === 0 && META_KEYS.has(key)) return []
      return collectFieldErrors(
        item,
        GENERAL_KEYS.has(key) ? path : [...path, fieldLabel(key)],
      )
    })
  }
  return []
}

const statusOf = (error: unknown) => {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === "number" ? status : undefined
}

const KEPT = "Je invoer is bewaard op deze telefoon."
const NOT_KEPT =
  "Ga niet terug en sluit de app niet, want dan ben je je invoer kwijt."

/** For a save that didn't reach the backend: no signal, or none at all. */
export const connectionErrorDescription = (areChangesStored: boolean) =>
  `De puntentelling is niet opgeslagen. ${areChangesStored ? KEPT : NOT_KEPT} Probeer het opnieuw zodra je bereik hebt.`

/**
 * The message for a failed save. Without a status the request didn't reach the backend (no
 * signal); a 400 is the backend rejecting the input, which saving again won't fix until it's
 * changed; anything else is the backend failing.
 */
export function describeSaveError(
  error: unknown,
  areChangesStored: boolean,
): { title: string; description: string } {
  const status = statusOf(error)
  const title = "Opslaan mislukt"

  if (status === undefined) {
    return { title, description: connectionErrorDescription(areChangesStored) }
  }

  const fieldErrors = status === 400 ? collectFieldErrors(error) : []
  if (fieldErrors.length > 0) {
    return {
      title,
      description: `De invoer is niet goedgekeurd. ${fieldErrors.join(" ")} Pas dit aan en sla opnieuw op.`,
    }
  }

  return {
    title,
    description: `Er ging iets mis bij het opslaan (foutcode ${status}). ${areChangesStored ? KEPT : NOT_KEPT} Probeer het later opnieuw.`,
  }
}
