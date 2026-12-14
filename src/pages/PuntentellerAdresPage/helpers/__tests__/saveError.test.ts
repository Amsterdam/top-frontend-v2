import { describe, expect, it } from "vitest"
import { collectFieldErrors, describeSaveError } from "../saveError"

/** An ApiError as useApiFetch throws it: the status plus the backend's JSON. */
const apiError = (status: number, json: Record<string, unknown> = {}) => ({
  status,
  message: "Bad Request",
  ...json,
})

describe("collectFieldErrors", () => {
  it("names the field of each message", () => {
    expect(
      collectFieldErrors(
        apiError(400, {
          huidige_huurprijs: ["Een geldig getal is vereist."],
          status_code: 400,
        }),
      ),
    ).toEqual(["Huidige huurprijs: Een geldig getal is vereist."])
  })

  it("numbers the items of a list, skipping the ones without errors", () => {
    expect(
      collectFieldErrors({
        vertrekken: [{}, { ruimte_m2: ["Dit veld is verplicht."] }],
      }),
    ).toEqual(["Vertrek 2 – Oppervlakte: Dit veld is verplicht."])
  })

  it("shows general errors without a field", () => {
    expect(
      collectFieldErrors({
        non_field_errors: ["Er is te weinig ingevuld."],
        detail: "Ongeldige invoer.",
      }),
    ).toEqual(["Er is te weinig ingevuld.", "Ongeldige invoer."])
  })

  it("makes a readable name of an unknown field", () => {
    expect(collectFieldErrors({ some_field: ["Fout."] })).toEqual([
      "Some field: Fout.",
    ])
  })
})

describe("describeSaveError", () => {
  it("says the input is kept when the request didn't reach the backend", () => {
    const { description } = describeSaveError(
      new TypeError("Failed to fetch"),
      true,
    )

    expect(description).toContain("Je invoer is bewaard op deze telefoon")
    expect(description).toContain("zodra je bereik hebt")
  })

  it("warns not to leave when the input couldn't be kept", () => {
    expect(
      describeSaveError(new TypeError("Failed to fetch"), false).description,
    ).toContain("Ga niet terug")
  })

  it("shows the backend's validation errors, to be fixed before saving again", () => {
    const { description } = describeSaveError(
      apiError(400, {
        huidige_huurprijs: ["Een geldig getal is vereist."],
        status_code: 400,
      }),
      true,
    )

    expect(description).toBe(
      "De invoer is niet goedgekeurd. Huidige huurprijs: Een geldig getal is vereist. Pas dit aan en sla opnieuw op.",
    )
  })

  it("gives the status of any other error, without mentioning signal", () => {
    const { description } = describeSaveError(apiError(500), true)

    expect(description).toContain("foutcode 500")
    expect(description).toContain("Je invoer is bewaard op deze telefoon")
    expect(description).not.toContain("bereik")
  })

  it("treats a 400 without field errors as any other error", () => {
    expect(describeSaveError(apiError(400), true).description).toContain(
      "foutcode 400",
    )
  })
})
