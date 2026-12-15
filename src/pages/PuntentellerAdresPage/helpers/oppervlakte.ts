import type { FieldError } from "react-hook-form"
import { toNumber } from "./decimal"

/** "20,5 m²": an oppervlakte the Dutch way, with up to 2 decimals. */
export const formatM2 = (oppervlakte: number) =>
  `${new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 }).format(oppervlakte)} m²`

/** A new, empty lengte x breedte = oppervlakte row. */
export const emptyVlak = (): Vlak => ({
  lengte: null,
  breedte: null,
  oppervlakte: null,
})

/** Lengte x breedte rounded to cm², or null while either is missing. */
export function multiply(lengte: unknown, breedte: unknown): number | null {
  const l = toNumber(lengte)
  const b = toNumber(breedte)
  return l !== null && b !== null ? Math.round(l * b * 100) / 100 : null
}

/**
 * The ruimte's oppervlakte: the rows' oppervlaktes added up, rounded to cm². Rows without an
 * oppervlakte don't count; null when no row has one.
 */
export function sumVlakken(vlakken: Vlak[] | undefined): number | null {
  const oppervlaktes = (vlakken ?? [])
    .map((vlak) => toNumber(vlak.oppervlakte))
    .filter((oppervlakte) => oppervlakte !== null)
  if (oppervlaktes.length === 0) return null

  const total = oppervlaktes.reduce((sum, oppervlakte) => sum + oppervlakte, 0)
  return Math.round(total * 100) / 100
}

type RoomList = "binnenruimtes" | "buitenruimtes"

/** The inputs of one row in page order, with their labels. */
const VLAK_LABELS = {
  lengte: "Lengte",
  breedte: "Breedte",
  oppervlakte: "Oppervlakte",
} as const

export type VlakField = keyof typeof VLAK_LABELS

export const VLAK_FIELDS = Object.keys(VLAK_LABELS) as VlakField[]

/** "Lengte", or "Lengte 2" once there are more rows, so each input has its own name. */
export const vlakLabel = (
  field: VlakField,
  vlakIndex: number,
  rowCount: number,
) => `${VLAK_LABELS[field]}${rowCount > 1 ? ` ${vlakIndex + 1}` : ""}`

/** The input name of one field of a row. */
export const vlakFieldName = <Field extends VlakField>(
  name: RoomList,
  index: number,
  vlakIndex: number,
  field: Field,
) => `${name}.${index}.vlakken.${vlakIndex}.${field}` as const

/**
 * The inputs to validate before a room is saved: every row's oppervlakte is required, so a row
 * is either filled in or removed; its lengte and breedte are optional, but have to be valid.
 * The room's own oppervlakte is the rows' total, not an input.
 */
export const vlakFieldNames = (
  name: RoomList,
  index: number,
  vlakken: Vlak[] | undefined,
) =>
  (vlakken ?? []).flatMap((_, vlakIndex) =>
    VLAK_FIELDS.map((field) => vlakFieldName(name, index, vlakIndex, field)),
  )

/**
 * The rows' errors by input name: mapErrorsToAlert only reads the top-level keys of the errors
 * object, so the nested ones need flattening first.
 */
export function vlakFieldErrors(
  name: RoomList,
  index: number,
  vlakErrors: unknown,
): Record<string, FieldError> {
  const rows = Array.isArray(vlakErrors)
    ? (vlakErrors as (Partial<Record<VlakField, FieldError>> | undefined)[])
    : []
  return Object.fromEntries(
    rows.flatMap((row, vlakIndex) =>
      VLAK_FIELDS.flatMap((field) => {
        const error = row?.[field]
        return error
          ? [[vlakFieldName(name, index, vlakIndex, field), error]]
          : []
      }),
    ),
  )
}
