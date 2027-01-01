import { describe, expect, it } from "vitest"
import {
  huurprijsopslagBedragen,
  huurvergelijking,
  regelLabel,
} from "../resultaatTeksten"

const resultaat = (
  maximale_huurprijs: PuntentellerResultaat["maximale_huurprijs"],
  huurprijsopslagen: PuntentellerResultaat["huurprijsopslagen"] = [],
) =>
  ({
    totaal_punten: 184,
    rubrieken: [],
    opslagen: [],
    huurprijsopslagen,
    huurprijsopslag_procent: 0,
    maximale_huurprijs,
  }) as PuntentellerResultaat

const MAXIMALE = { bedrag: 1000, met_opslagen: 1200, prijspeil: "2026-01-01" }

describe("regelLabel", () => {
  const regel = {
    omschrijving: "Inbouw kookplaat gas",
    punten: 0.5,
    ruimte: "Keuken",
    aantal: 1,
    factor: 0.5,
  }

  it("shows the ruimte and the berekening", () => {
    expect(regelLabel(regel)).toBe("Keuken: Inbouw kookplaat gas (1 × 0,5)")
  })

  it("leaves out the berekening when the factor is 1 or unknown", () => {
    expect(regelLabel({ ...regel, factor: 1 })).toBe(
      "Keuken: Inbouw kookplaat gas",
    )
    expect(regelLabel({ ...regel, ruimte: null, factor: null })).toBe(
      "Inbouw kookplaat gas",
    )
  })
})

describe("huurprijsopslagBedragen", () => {
  it("splits the opslag over the opslagen by their procent", () => {
    expect(
      huurprijsopslagBedragen(
        resultaat(MAXIMALE, [
          { naam: "Monument", procent: 15 },
          { naam: "Nieuwbouw", procent: 5 },
        ]),
      ),
    ).toEqual([
      { label: "Opslag Monument (15%)", bedrag: 150 },
      { label: "Opslag Nieuwbouw (5%)", bedrag: 50 },
    ])
  })

  it("keeps the WOZ-opslag apart from the opslagen by procent", () => {
    expect(
      huurprijsopslagBedragen(
        resultaat(
          {
            ...MAXIMALE,
            met_opslagen: 1350,
            woz_opslag: 200,
            punten_zonder_woz_cap: 217,
          },
          [{ naam: "Monument", procent: 15 }],
        ),
      ),
    ).toEqual([
      { label: "Opslag Monument (15%)", bedrag: 150 },
      { label: "WOZ-opslag (217 punten zonder WOZ-cap)", bedrag: 200 },
    ])
  })

  it("has no WOZ-opslag when it's 0", () => {
    expect(
      huurprijsopslagBedragen(
        resultaat({
          ...MAXIMALE,
          met_opslagen: 1000,
          woz_opslag: 0,
          punten_zonder_woz_cap: null,
        }),
      ),
    ).toEqual([])
  })
})

describe("huurvergelijking", () => {
  it("is nothing without a huidige huurprijs", () => {
    expect(huurvergelijking(resultaat(MAXIMALE), null)).toBeNull()
    expect(huurvergelijking(resultaat(MAXIMALE), "")).toBeNull()
    expect(huurvergelijking(resultaat(MAXIMALE), "0")).toBeNull()
  })

  it("only says an invalid huidige huurprijs is invalid", () => {
    expect(huurvergelijking(resultaat(MAXIMALE), "-5")).toEqual({
      isOngeldig: true,
    })
  })

  it("compares a saved huurprijs with cents to the maximale", () => {
    expect(huurvergelijking(resultaat(MAXIMALE), "1250.5")).toEqual({
      isOngeldig: false,
      huidige: 1250.5,
      verschilTekst: expect.stringMatching(
        /^Huidige huur ligt €\s50,50 boven de maximale huurprijs\. 4,21% boven maximum\.$/,
      ),
      isMaximaleNul: false,
    })
  })

  it("only gives the huidige huurprijs without a maximale", () => {
    expect(huurvergelijking(resultaat(null), "900")).toEqual({
      isOngeldig: false,
      huidige: 900,
    })
  })
})
