const MAX_DECIMALS = 2

export const THOUSANDS_SEPARATOR_MESSAGE =
  "Vul het bedrag in zonder punt of komma voor duizendtallen, bijvoorbeeld 1250."
export const INVALID_HUURPRIJS_MESSAGE =
  "Vul een geldige huurprijs van 0 euro of meer in."

/** Digits with at most one decimal separator, a comma or a dot; group 1 holds the decimals. */
const DECIMAL_PATTERN = /^-?(?:\d+(?:[.,](\d*))?|[.,](\d+))$/
/** Digits in groups of three: "1.250", "1,250", "1.250,50". */
const THOUSANDS_PATTERN = /^-?[1-9]\d{0,2}(?:[.,]\d{3})+(?:[.,]\d*)?$/
const WHOLE_NUMBER_PATTERN = /^\d+$/

/**
 * The number fields are typed as numbers, but TextInputControl renders a Controller, which
 * ignores valueAsNumber, so a typed-in value arrives as the input's string: "12,5" or "12.5".
 * Returns null for an empty or invalid value.
 */
export function toNumber(value: unknown): number | null {
  if (value == null || value === "") return null
  const number = Number(
    typeof value === "string" ? value.replace(",", ".") : value,
  )
  return Number.isFinite(number) ? number : null
}

/**
 * What a decimal field shows: a number (prefilled, saved or calculated) with a decimal comma,
 * typed-in text as it was typed (see withDecimalComma for when the field is left).
 */
export function toInputValue(value: unknown): string {
  if (value == null || Number.isNaN(value)) return ""
  return typeof value === "number"
    ? String(value).replace(".", ",")
    : String(value)
}

type DecimalProblem = "invalid" | "negative" | "decimals"

function decimalProblem(value: unknown): DecimalProblem | undefined {
  const text = toInputValue(value).trim()
  const match = DECIMAL_PATTERN.exec(text)
  if (!match) return "invalid"
  if (text.startsWith("-")) return "negative"

  // Only for typed-in text: a prefilled number isn't the user's to correct.
  const decimals = match[1] ?? match[2] ?? ""
  return typeof value === "string" && decimals.length > MAX_DECIMALS
    ? "decimals"
    : undefined
}

/**
 * "3.5" as "3,5". Text that isn't a valid decimal is left alone, so the error is about what the
 * user typed ("1.250").
 */
export const withDecimalComma = (text: string) =>
  decimalProblem(text) ? text : text.replace(".", ",")

const isEmpty = (value: unknown) => value == null || value === ""

// The errors below are undefined for an empty value: whether that's allowed is up to the
// field's `required`.

/** What's wrong with a decimal field's value, if anything; starts with the field's label. */
export function decimalError(
  value: unknown,
  label: string,
): string | undefined {
  if (isEmpty(value)) return undefined
  switch (decimalProblem(value)) {
    case "invalid":
      return `${label}: vul een getal in, bijvoorbeeld 12,5.`
    case "negative":
      return `${label}: vul een getal van 0 of hoger in.`
    case "decimals":
      return `${label}: vul maximaal ${MAX_DECIMALS} cijfers achter de komma in.`
    default:
      return undefined
  }
}

/**
 * What's wrong with the huidige huurprijs, if anything. Three digits after a separator are
 * taken for duizendtallen, as "1.250" would otherwise be a huurprijs of 1,25 euro.
 */
export function huurprijsError(value: unknown): string | undefined {
  if (isEmpty(value)) return undefined
  if (typeof value === "string" && THOUSANDS_PATTERN.test(value.trim())) {
    return THOUSANDS_SEPARATOR_MESSAGE
  }
  const problem = decimalProblem(value)
  return problem === "decimals"
    ? decimalError(value, "Huidige huurprijs")
    : problem && INVALID_HUURPRIJS_MESSAGE
}

/** What's wrong with a whole number field's value, if anything: it takes digits only. */
export function wholeNumberError(
  value: unknown,
  label: string,
): string | undefined {
  if (isEmpty(value) || WHOLE_NUMBER_PATTERN.test(String(value).trim())) {
    return undefined
  }
  return `${label}: vul alleen cijfers in, zonder punt of komma.`
}
