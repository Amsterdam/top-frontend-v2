import { describe, expect, it } from "vitest"
import { findMissingFields } from "../findMissingFields"

/** Values with every required field filled in. */
const complete = (
  overrides: Partial<GebruikersinvoerFormValues> = {},
): GebruikersinvoerFormValues =>
  ({
    binnenruimtes: [],
    buitenruimtes: [],
    woz_waarde: 374000,
    woz_peildatum_jaar: 2025,
    energie_type: "label",
    energielabel_klasse: "C",
    energie_index: null,
    bouwjaar: null,
    type_woning: "Eengezinswoning",
    monument: false,
    monument_soort: "geen_monument",
    zorgwoning: "false",
    woonvoorziening_handicap: "false",
    woonvoorziening_handicap_netto_investering: "",
    opgeleverd_2015_tot_en_met_2019: "false",
    in_gebruik_genomen_na_1_juli_2024: "false",
    kleiner_dan_40_m2_opgeleverd_2018_2022: "false",
    bijzondere_voorziening_intercom_met_beeld: "false",
    ...overrides,
  }) as GebruikersinvoerFormValues

const binnenruimte = (
  type: BinnenruimteType,
  overrides: Partial<Binnenruimte> = {},
): Binnenruimte => ({
  type,
  vlakken: [],
  oppervlakte: 12,
  verwarmd: "true",
  verkoeld: "false",
  aantal_adressen: 1,
  ...overrides,
})

const buitenruimte = (
  type: BuitenruimteType,
  overrides: Partial<Buitenruimte> = {},
): Buitenruimte => ({
  type,
  vlakken: [],
  oppervlakte: 8,
  aantal_adressen: 1,
  ...overrides,
})

const names = (values: GebruikersinvoerFormValues) =>
  findMissingFields(values).map(({ name }) => name)

describe("findMissingFields", () => {
  it("finds nothing when everything required is filled in", () => {
    expect(findMissingFields(complete())).toEqual([])
  })

  it("lists the missing woninggegevens with their step and message", () => {
    expect(
      findMissingFields(
        complete({
          woz_waarde: Number.NaN,
          type_woning: null,
        }),
      ),
    ).toEqual([
      { step: 0, name: "woz_waarde", message: "WOZ-waarde is verplicht" },
      { step: 0, name: "type_woning", message: "Type woning is verplicht" },
    ])
  })

  it("only requires the WOZ-peildatum when there are peildata to choose from", () => {
    const values = complete({ woz_peildatum_jaar: null as unknown as number })
    const invoerwaarden = {
      woz_waarden: [{ peildatum: "2025-01-01", vastgestelde_waarde: 374000 }],
    } as PuntentellerInvoerwaarden

    expect(findMissingFields(values)).toEqual([])
    expect(
      findMissingFields(values, { ...invoerwaarden, woz_waarden: [] }),
    ).toEqual([])
    expect(
      findMissingFields(values, invoerwaarden).map(({ name }) => name),
    ).toEqual(["woz_peildatum_jaar"])
  })

  it.each([
    ["label", "energielabel_klasse"],
    ["index", "energie_index"],
    ["bouwjaar", "bouwjaar"],
  ] as const)(
    "only requires the field of the chosen energie_type %s",
    (energieType, name) => {
      expect(
        names(
          complete({
            energie_type: energieType,
            energielabel_klasse: "",
            energie_index: null,
            bouwjaar: null,
          }),
        ),
      ).toEqual([name])
    },
  )

  it("lists the missing fields of each binnenruimte under its step, with its label", () => {
    expect(
      findMissingFields(
        complete({
          binnenruimtes: [
            binnenruimte("Slaapkamer"),
            binnenruimte("Slaapkamer", { oppervlakte: null, verwarmd: null }),
          ],
        }),
      ),
    ).toEqual([
      {
        step: 1,
        name: "binnenruimtes.1.oppervlakte",
        message: "Slaapkamer 2: Vul de oppervlakte in.",
      },
      {
        step: 1,
        name: "binnenruimtes.1.verwarmd",
        message: "Slaapkamer 2: Geef aan of de ruimte verwarmd is",
      },
    ])
  })

  it("follows the questions a binnenruimte type asks", () => {
    // An overloop asks neither oppervlakte nor verkoeld.
    expect(
      names(
        complete({
          binnenruimtes: [
            binnenruimte("Overloop", { oppervlakte: null, verkoeld: null }),
          ],
        }),
      ),
    ).toEqual([])
    // Verkoeld is only asked when the ruimte is verwarmd.
    expect(
      names(
        complete({
          binnenruimtes: [
            binnenruimte("Woonkamer", { verwarmd: "false", verkoeld: null }),
            binnenruimte("Slaapkamer", { verwarmd: "true", verkoeld: null }),
          ],
        }),
      ),
    ).toEqual(["binnenruimtes.1.verkoeld"])
  })

  it("requires the voorzieningen marked required for the binnenruimte type", () => {
    expect(
      names(
        complete({
          binnenruimtes: [binnenruimte("Badkamer", { douche_bad: "" })],
        }),
      ),
    ).toEqual(["binnenruimtes.0.douche_bad"])
  })

  it("lists the missing oppervlakte of each buitenruimte; a parkeerruimte has none", () => {
    expect(
      findMissingFields(
        complete({
          buitenruimtes: [
            buitenruimte("Balkon", { oppervlakte: null }),
            buitenruimte("Parkeerruimte", {
              oppervlakte: null,
              parkeerplekken_buiten_zonder_dak: "1",
            }),
          ],
        }),
      ),
    ).toEqual([
      {
        step: 2,
        name: "buitenruimtes.0.oppervlakte",
        message: "Balkon: Vul de oppervlakte in.",
      },
    ])
  })

  // The form holds typed-in text in fields that are typed as numbers.
  const typed = (value: string) => value as unknown as number

  it("lists invalid numbers, which the step itself doesn't stop when a tab is clicked", () => {
    expect(
      findMissingFields(
        complete({
          woz_waarde: typed("350.000"),
          energie_type: "index",
          energie_index: typed("abc"),
          huidige_huurprijs: "1.250",
          binnenruimtes: [
            binnenruimte("Slaapkamer", {
              vlakken: [
                { lengte: null, breedte: null, oppervlakte: typed("12,5") },
                { lengte: typed("-1"), breedte: null, oppervlakte: 3 },
              ],
            }),
          ],
        }),
      ),
    ).toEqual([
      {
        step: 0,
        name: "woz_waarde",
        message: "WOZ-waarde: vul alleen cijfers in, zonder punt of komma.",
      },
      {
        step: 0,
        name: "energie_index",
        message: "Energie-index: vul een getal in, bijvoorbeeld 12,5.",
      },
      {
        step: 0,
        name: "huidige_huurprijs",
        message:
          "Vul het bedrag in zonder punt of komma voor duizendtallen, bijvoorbeeld 1250.",
      },
      {
        step: 1,
        name: "binnenruimtes.0.vlakken.1.lengte",
        message: "Slaapkamer: Lengte 2: vul een getal van 0 of hoger in.",
      },
    ])
  })

  it("lists each oppervlakte row without an oppervlakte, linked to that row", () => {
    expect(
      names(
        complete({
          binnenruimtes: [
            binnenruimte("Woonkamer", {
              vlakken: [
                { lengte: 5, breedte: 4, oppervlakte: 20 },
                { lengte: null, breedte: null, oppervlakte: null },
              ],
              oppervlakte: 20,
            }),
          ],
        }),
      ),
    ).toEqual(["binnenruimtes.0.vlakken.1.oppervlakte"])
  })

  it("lists a parkeerruimte with more laadpalen than parkeerplekken", () => {
    const parkeerruimte = (laadpaal: string) =>
      buitenruimte("Parkeerruimte", {
        oppervlakte: null,
        parkeerplekken_afgesloten_parkeergarage: "1",
        parkeerplekken_buiten_zonder_dak: "1",
        laadpaal,
      })

    expect(
      findMissingFields(complete({ buitenruimtes: [parkeerruimte("3")] })),
    ).toEqual([
      {
        step: 2,
        name: "buitenruimtes.0.laadpaal",
        message:
          "Parkeerruimte: Vul niet meer laadpalen in dan er parkeerplekken zijn.",
      },
    ])
    expect(
      findMissingFields(complete({ buitenruimtes: [parkeerruimte("2")] })),
    ).toEqual([])
  })

  it("requires at least one parkeerplek for a parkeerruimte", () => {
    expect(
      findMissingFields(
        complete({ buitenruimtes: [buitenruimte("Parkeerruimte")] }),
      ),
    ).toEqual([
      {
        step: 2,
        name: "buitenruimtes.0.parkeerplekken_afgesloten_parkeergarage",
        message: "Parkeerruimte: Kies minimaal 1 type parkeerplek.",
      },
    ])
    expect(
      names(
        complete({
          buitenruimtes: [
            buitenruimte("Parkeerruimte", {
              parkeerplekken_buiten_met_dak: "2",
            }),
          ],
        }),
      ),
    ).toEqual([])
  })

  it("lists the missing bijzonderheden", () => {
    expect(
      findMissingFields(complete({ monument_soort: null, zorgwoning: "" })),
    ).toEqual([
      {
        step: 3,
        name: "monument_soort",
        message: "Geef aan of de woning een monument is",
      },
      {
        step: 3,
        name: "zorgwoning",
        message: "Geef aan of de woning een zorgwoning is",
      },
    ])
  })

  it("only requires the netto investering when there are woonvoorzieningen", () => {
    expect(names(complete({ woonvoorziening_handicap: "false" }))).toEqual([])
    expect(
      findMissingFields(complete({ woonvoorziening_handicap: "true" })),
    ).toEqual([
      {
        step: 3,
        name: "woonvoorziening_handicap_netto_investering",
        message: "Netto investering voor de voorzieningen is verplicht",
      },
    ])
    expect(
      names(
        complete({
          woonvoorziening_handicap: "true",
          woonvoorziening_handicap_netto_investering: "12500",
        }),
      ),
    ).toEqual([])
  })
})
