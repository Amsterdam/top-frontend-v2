import { formatPunten } from "@/shared/formatPunten"
import { huurprijsError, toNumber } from "../helpers/decimal"
import type { Huursegment } from "./berekening"

// What the resultaat-stap and the pdf both say, so the pdf shows what's on the screen.

export const formatEuro = (bedrag: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(
    bedrag,
  )

export const formatRange = ({ from, to }: Huursegment) =>
  to === Infinity ? `${from} punten of meer` : `${from} t/m ${to} punten`

/** Every rubriek and opslag, in the order the backend gives them. */
export const allRubrieken = (resultaat: PuntentellerResultaat) => [
  ...resultaat.rubrieken,
  ...resultaat.opslagen,
]

/**
 * One regel's label, with its berekening inline. Without one when the factor is 1: then the
 * aantal is the punten already.
 */
export function regelLabel({
  ruimte,
  omschrijving,
  aantal,
  factor,
}: PuntentellerRegel) {
  const berekening =
    aantal !== null && factor !== null && factor !== 1
      ? ` (${formatPunten(aantal)} × ${formatPunten(factor)})`
      : ""
  return `${ruimte ? `${ruimte}: ` : ""}${omschrijving}${berekening}`
}

/**
 * The opslagen on the basishuurprijs in euro's. The backend gives the WOZ-opslag as an amount,
 * but only the total of the others; that's split over them by their procent. Together they add
 * up to the difference between the basishuurprijs and the maximale huurprijs.
 */
export function huurprijsopslagBedragen(resultaat: PuntentellerResultaat) {
  const huurprijs = resultaat.maximale_huurprijs
  if (!huurprijs) return []

  const wozOpslag = huurprijs.woz_opslag ?? 0
  const totaal = huurprijs.met_opslagen - huurprijs.bedrag - wozOpslag
  const totaalProcent = resultaat.huurprijsopslagen.reduce(
    (sum, o) => sum + o.procent,
    0,
  )
  const opslagen = resultaat.huurprijsopslagen.map(({ naam, procent }) => ({
    label: `Opslag ${naam} (${formatPunten(procent)}%)`,
    bedrag: totaalProcent ? (totaal * procent) / totaalProcent : 0,
  }))
  if (wozOpslag <= 0) return opslagen

  const punten = huurprijs.punten_zonder_woz_cap
  return [
    ...opslagen,
    {
      label: `WOZ-opslag${punten ? ` (${formatPunten(punten)} punten zonder WOZ-cap)` : ""}`,
      bedrag: wozOpslag,
    },
  ]
}

export const ONGELDIGE_HUIDIGE_HUURPRIJS =
  "Vul bij Woning een geldige huurprijs van 0 euro of meer in."
export const GEEN_PERCENTAGE_BIJ_NUL =
  "Het verschil in percentage kan niet worden berekend bij een maximale huurprijs van 0 euro."

/**
 * The huidige huurprijs next to the maximale: none when it isn't filled in (or is 0), only
 * that it's invalid when it is, otherwise the amount and how far it's from the maximale.
 */
export function huurvergelijking(
  resultaat: PuntentellerResultaat,
  huidigeHuurprijs: unknown,
) {
  const huidige = toNumber(huidigeHuurprijs)
  if (huidige === null || huidige === 0) return null
  if (huurprijsError(huidigeHuurprijs)) return { isOngeldig: true as const }

  const maximale = resultaat.maximale_huurprijs?.met_opslagen
  if (maximale === undefined) return { isOngeldig: false as const, huidige }

  const verschil = maximale - huidige
  const richting = verschil < 0 ? "boven" : "onder"
  const procent =
    maximale > 0 && verschil !== 0
      ? ` ${new Intl.NumberFormat("nl-NL", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format((Math.abs(verschil) / maximale) * 100)}% ${richting} maximum.`
      : ""
  return {
    isOngeldig: false as const,
    huidige,
    verschilTekst:
      verschil === 0
        ? "Huidige huur is gelijk aan de maximale huurprijs."
        : `Huidige huur ligt ${formatEuro(Math.abs(verschil))} ${richting} de maximale huurprijs.${procent}`,
    isMaximaleNul: maximale === 0,
  }
}
