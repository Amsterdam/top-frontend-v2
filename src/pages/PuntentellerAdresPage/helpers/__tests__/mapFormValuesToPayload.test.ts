import { describe, expect, it } from "vitest"
import { mapFormValuesToPayload } from "../mapFormValuesToPayload"

// Fields the mapper doesn't find count as "0"/"nee", so a partial set of values is enough.
const formValues = (overrides: Partial<GebruikersinvoerFormValues> = {}) =>
  ({
    binnenruimtes: [],
    buitenruimtes: [],
    ...overrides,
  }) as GebruikersinvoerFormValues

const binnenruimte = (
  type: BinnenruimteType,
  overrides: Partial<Binnenruimte> = {},
): Binnenruimte => ({
  type,
  vlakken: [],
  oppervlakte: 10,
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

describe("mapFormValuesToPayload", () => {
  describe("binnenruimtes", () => {
    it("sorts the rooms into vertrekken, overige ruimten and verkeersruimten", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Woonkamer", { verkoeld: "true" }),
            binnenruimte("Berging", { verwarmd: "false" }),
            binnenruimte("Overloop", { oppervlakte: null }),
          ],
        }),
      )

      expect(payload.vertrekken).toEqual([
        expect.objectContaining({
          naam: "woonkamer",
          ruimte_m2: "10",
          verwarmd: true,
          gekoeld: true,
        }),
      ])
      expect(payload.overige_ruimten).toEqual([
        expect.objectContaining({
          naam: "berging",
          ruimte_m2: "10",
          verwarmd: false,
        }),
      ])
      expect(payload.overige_ruimten[0]).not.toHaveProperty("gekoeld")
      expect(payload.verkeersruimten).toEqual([
        {
          naam: "verkeersruimte",
          weergavenaam: "Overloop",
          ruimte_m2: "0",
          verwarmd: true,
          aantal_adressen_met_toegang_en_gebruiksrecht: 1,
        },
      ])
    })

    it("sends each room's type as weergavenaam, also where types share a naam", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Woonkamer met open keuken"),
            binnenruimte("Keuken"),
            binnenruimte("Kleine kamer (kleiner dan 4 m²)"),
          ],
        }),
      )

      expect(payload.vertrekken).toEqual([
        expect.objectContaining({
          naam: "keuken",
          weergavenaam: "Woonkamer met open keuken",
        }),
        expect.objectContaining({ naam: "keuken", weergavenaam: "Keuken" }),
      ])
      expect(payload.overige_ruimten).toEqual([
        expect.objectContaining({
          naam: "berging",
          weergavenaam: "Kleine kamer (kleiner dan 4 m²)",
        }),
      ])
    })

    it("sends the aantal adressen of each room, 1 when unset", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Woonkamer", { aantal_adressen: 4 }),
            binnenruimte("Berging", { aantal_adressen: null }),
            binnenruimte("Overloop", { aantal_adressen: 2 }),
          ],
        }),
      )

      const aantal = "aantal_adressen_met_toegang_en_gebruiksrecht"
      expect(payload.vertrekken[0][aantal]).toBe(4)
      expect(payload.overige_ruimten[0][aantal]).toBe(1)
      expect(payload.verkeersruimten[0][aantal]).toBe(2)
    })

    it.each(["12.345", "12,345"])(
      "sends a typed-in oppervlakte %j as a decimal string",
      (oppervlakte) => {
        const payload = mapFormValuesToPayload(
          formValues({
            binnenruimtes: [
              binnenruimte("Slaapkamer", {
                oppervlakte: oppervlakte as unknown as number,
              }),
            ],
          }),
        )

        expect(payload.vertrekken[0].ruimte_m2).toBe("12.35")
      },
    )

    it("maps the zolder types onto zolder, with or without vaste trap", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Zolderberging met vaste trap"),
            binnenruimte("Zolderberging zonder vaste trap"),
          ],
        }),
      )

      expect(payload.overige_ruimten).toEqual([
        expect.objectContaining({ naam: "zolder", heeft_vaste_trap: true }),
        expect.objectContaining({ naam: "zolder", heeft_vaste_trap: false }),
      ])
    })

    it("sends each badkamer with its own voorzieningen", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Badkamer", {
              douche_bad: "baddouche",
              wastafel: "2",
              toilet_hangend: "1",
            }),
            binnenruimte("Badkamer", { douche_bad: "douche", wastafel: "1" }),
          ],
        }),
      )

      expect(payload.vertrekken).toEqual([
        expect.objectContaining({
          naam: "badkamer",
          douche: 0,
          bad: 0,
          baddouche: 1,
          wastafel: 2,
          toilet_hangend: 1,
        }),
        expect.objectContaining({
          naam: "badkamer",
          douche: 1,
          baddouche: 0,
          wastafel: 1,
          toilet_hangend: 0,
        }),
      ])
    })

    it("sends the sanitair of a slaapkamer met wastafel on the slaapkamer", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Slaapkamer met wastafel, douche of bad", {
              douche_bad: "douche",
              wastafel: "1",
            }),
          ],
        }),
      )

      expect(payload.vertrekken).toEqual([
        expect.objectContaining({ naam: "slaapkamer", douche: 1, wastafel: 1 }),
      ])
    })

    it("sends a voorziening in andere ruimte as a room without m² and not verwarmd", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Keuken in andere ruimte", {
              oppervlakte: null,
              inbouw_koelkast: "1",
            }),
          ],
        }),
      )

      expect(payload.vertrekken).toEqual([
        expect.objectContaining({
          naam: "keuken",
          ruimte_m2: "0",
          verwarmd: false,
          inbouw_koelkast: 1,
        }),
      ])
    })

    it("maps the keuken's aanrechtlengte and sends the kranen met kookfunctie as they are", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Woonkamer met open keuken", {
              aanrechtlengte: "1_tot_2_meter",
              eenhandsmengkraan: "1",
              thermostatische_mengkraan_kookfunctie: "1",
            }),
          ],
        }),
      )

      // The backend counts a kraan met kookfunctie as the mengkraan plus a kokendwaterfunctie.
      expect(payload.vertrekken[0]).toEqual(
        expect.objectContaining({
          naam: "keuken",
          aanrechtlengte_meters: "1.5",
          eenhandsmengkraan: 1,
          eenhandsmengkraan_kookfunctie: 0,
          thermostatische_mengkraan: 0,
          thermostatische_mengkraan_kookfunctie: 1,
          kokendwaterfunctie: 0,
        }),
      )
    })

    it("maps a toiletruimte with its own toilet and wastafel", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          binnenruimtes: [
            binnenruimte("Toiletruimte", {
              toilet_staand: "1",
              toilet_hangend: "1",
              wastafel: "1",
            }),
          ],
        }),
      )

      expect(payload.overige_ruimten).toEqual([
        expect.objectContaining({
          naam: "toiletruimte",
          toilet_hangend: 1,
          toilet_staand: 1,
          wastafel: 1,
        }),
      ])
    })
  })

  describe("buitenruimtes", () => {
    it("sends a buitenruimte for 1 adres as privé and for more as gemeenschappelijk", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          buitenruimtes: [
            buitenruimte("Balkon"),
            buitenruimte("Achtertuin", { oppervlakte: 40, aantal_adressen: 4 }),
          ],
        }),
      )

      expect(payload.buitenruimten).toEqual([
        { naam: "prive_buitenruimte", weergavenaam: "Balkon", ruimte_m2: "8" },
        {
          naam: "gemeenschappelijke_buitenruimte",
          weergavenaam: "Achtertuin",
          ruimte_m2: "40",
          aantal_adressen_met_toegang_en_gebruiksrecht: 4,
        },
      ])
    })

    it("sends a parkeerruimte with its plekken per type and laadpalen", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          buitenruimtes: [
            buitenruimte("Parkeerruimte", {
              aantal_adressen: 3,
              parkeerplekken_afgesloten_parkeergarage: "1",
              parkeerplekken_buiten_met_dak: "0",
              parkeerplekken_buiten_zonder_dak: "2",
              laadpaal: "2",
            }),
          ],
        }),
      )

      expect(payload.buitenruimten).toEqual([])
      expect(payload.parkeerruimten).toEqual([
        {
          naam: "buitenruimte_parkeerplaats",
          weergavenaam: "Parkeerruimte",
          aantal_gesloten_garage_bij_complex: 1,
          aantal_buiten_bij_complex_met_dak: 0,
          aantal_buiten_bij_complex_zonder_dak: 2,
          aantal_adressen_met_toegang_en_gebruiksrecht: 3,
          aantal_laadpalen: 2,
        },
      ])
      expect(payload.bijzondere_voorziening_laadpalen).toBe(0)
    })

    it("sends the laadpalen as they are, and no losse laadpalen", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          buitenruimtes: [
            buitenruimte("Parkeerruimte", {
              parkeerplekken_afgesloten_parkeergarage: "0",
              parkeerplekken_buiten_met_dak: "1",
              parkeerplekken_buiten_zonder_dak: "0",
              laadpaal: "3",
            }),
          ],
        }),
      )

      // More laadpalen than plekken isn't valid (see BuitenruimteFields); the backend refuses it.
      expect(payload.parkeerruimten).toEqual([
        expect.objectContaining({ aantal_laadpalen: 3 }),
      ])
      expect(payload.bijzondere_voorziening_laadpalen).toBe(0)
    })
  })

  describe("woning en bijzonderheden", () => {
    it.each([
      [750, "750"],
      ["750.50", "750.5"],
      ["750,50", "750.5"],
      [0, "0"],
      ["0", "0"],
      ["", null],
      [null, null],
      [undefined, null],
    ])("maps huidige_huurprijs %s to %s", (huurprijs, expected) => {
      const payload = mapFormValuesToPayload(
        formValues({ huidige_huurprijs: huurprijs }),
      )

      expect(payload.huidige_huurprijs).toBe(expected)
    })

    it("maps the woninggegevens and ja/nee-vragen", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          bouwjaar: 1970,
          gebruiksoppervlakte: 90,
          woz_waarde: 374000,
          woz_peildatum_jaar: "2025" as unknown as number,
          energie_type: "label",
          energielabel_klasse: "C",
          type_woning: "Eengezinswoning",
          monument: true,
          monument_soort: "rijksmonument_contract_na_1_juli_2024",
          zorgwoning: "true",
          in_gebruik_genomen_na_1_juli_2024: "true",
          opgeleverd_2015_tot_en_met_2019: "true",
          kleiner_dan_40_m2_opgeleverd_2018_2022: "false",
          woonvoorziening_handicap: "true",
          woonvoorziening_handicap_netto_investering: "12500",
          bijzondere_voorziening_intercom_met_beeld: "true",
        }),
      )

      expect(payload).toEqual(
        expect.objectContaining({
          energie: { type: "label", waarde: "C" },
          is_eengezinswoning: true,
          completed: false,
          gebruiksoppervlakte: 90,
          woz_waarde: 374000,
          woz_peildatum_jaar: 2025,
          monument: true,
          monument_soort: "rijksmonument",
          huurovereenkomst_afgesloten_op: null,
          zorgwoning: true,
          nieuwbouw: true,
          woz_nieuwbouw_2015_2019: true,
          woz_kleine_nieuwbouwwoning: false,
          woonvoorziening_handicap: true,
          woonvoorziening_handicap_netto_investering: "12500",
          bijzondere_voorziening_intercom_met_beeld: true,
        }),
      )
    })

    it("sends the energie-index when that's the chosen energie_type", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          energie_type: "index",
          energielabel_klasse: "C",
          energie_index: "1.45" as unknown as number,
        }),
      )

      expect(payload.energie).toEqual({ type: "index", waarde: "1.45" })
    })

    it("sends the bouwjaar when that's the chosen energie_type, also when a label is known", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          energie_type: "bouwjaar",
          energielabel_klasse: "C",
          energie_index: 1.45,
          bouwjaar: "1977" as unknown as number,
        }),
      )

      expect(payload.energie).toEqual({ type: "bouwjaar", waarde: "1977" })
      expect(payload).not.toHaveProperty("bouwjaar")
    })

    it.each([
      ["label", { energielabel_klasse: "" }],
      ["index", { energie_index: null }],
    ] as const)(
      "falls back to the bouwjaar when the chosen %s is missing",
      (energieType, values) => {
        const payload = mapFormValuesToPayload(
          formValues({ energie_type: energieType, bouwjaar: 1970, ...values }),
        )

        expect(payload.energie).toEqual({ type: "bouwjaar", waarde: "1970" })
      },
    )

    it("sends no netto investering without woonvoorzieningen", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          woonvoorziening_handicap: "false",
          woonvoorziening_handicap_netto_investering: "12500",
        }),
      )

      expect(payload.woonvoorziening_handicap_netto_investering).toBeNull()
    })

    it("sends geen monument and an unknown type woning as null", () => {
      const payload = mapFormValuesToPayload(
        formValues({
          type_woning: null,
          monument: false,
          monument_soort: "geen_monument",
        }),
      )

      expect(payload.is_eengezinswoning).toBeNull()
      expect(payload.monument_soort).toBeNull()
    })

    it.each([
      ["gemeentelijk_of_provinciaal_monument", "gemeentelijk_monument", null],
      [
        "beschermd_stads_en_dorpsgezicht",
        "beschermd_stads_of_dorpsgezicht",
        null,
      ],
      [
        "rijksmonument_contract_voor_1_juli_2024",
        "rijksmonument",
        "2024-06-30",
      ],
      ["rijksmonument_contract_na_1_juli_2024", "rijksmonument", null],
    ])(
      "maps monument_soort %s onto the backend's %s",
      (formSoort, monumentSoort, contractdatum) => {
        const payload = mapFormValuesToPayload(
          formValues({ monument: true, monument_soort: formSoort }),
        )

        expect(payload.monument).toBe(true)
        expect(payload.monument_soort).toBe(monumentSoort)
        expect(payload.huurovereenkomst_afgesloten_op).toBe(contractdatum)
      },
    )
  })
})
