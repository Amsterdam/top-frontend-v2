// @vitest-environment node
import { describe, expect, it } from "vitest"
import { Font, renderToBuffer } from "@react-pdf/renderer"
import regularFont from "@/assets/fonts/AmsterdamSans-Regular.ttf?url"
import boldFont from "@/assets/fonts/AmsterdamSans-Bold.ttf?url"
import { PuntentellingPdfDocument } from "../PuntentellingPdfDocument"

// Renders the real pdf, to catch what react-pdf only finds out while laying it out.

// In a test, a ?url import is the file's path from the project root ("/src/assets/..."), and
// react-pdf reads the font from disk.
const projectRoot = new URL(import.meta.url).pathname.split("/src/")[0]
const fontPath = (url: string) => projectRoot + url

const RESULTAAT: PuntentellerResultaat = {
  totaal_punten: 30,
  rubrieken: [
    {
      naam: "Keuken",
      punten: 35,
      regels: [
        {
          omschrijving: "Inbouw kookplaat gas",
          punten: 35,
          ruimte: "Keuken",
          aantal: 70,
          factor: 0.5,
        },
      ],
    },
    {
      naam: "Buitenruimten",
      punten: -5,
      regels: [
        {
          omschrijving: "Geen buitenruimte",
          punten: -5,
          ruimte: null,
          aantal: null,
          factor: null,
        },
      ],
    },
  ],
  opslagen: [],
  huurprijsopslagen: [{ naam: "Gemeentelijk monument", procent: 5 }],
  huurprijsopslag_procent: 5,
  maximale_huurprijs: {
    bedrag: 300,
    met_opslagen: 315,
    prijspeil: "2026-01-01",
  },
}

const render = (
  props: Partial<Parameters<typeof PuntentellingPdfDocument>[0]>,
) =>
  renderToBuffer(
    <PuntentellingPdfDocument
      resultaat={RESULTAAT}
      huidigeHuurprijs="320.5"
      adres="Tjasker 78, 1035CT"
      completed={false}
      gemaaktOp={new Date(2026, 11, 15)}
      {...props}
    />,
  )

describe("PuntentellingPdfDocument", () => {
  it("renders in Amsterdam Sans", async () => {
    Font.register({
      family: "Amsterdam Sans",
      fonts: [
        {
          src: fontPath(regularFont),
          fontWeight: "normal",
        },
        {
          src: fontPath(boldFont),
          fontWeight: "bold",
        },
      ],
    })

    const pdf = await render({})

    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-")
  })

  it("renders in the fallback font, without a maximale huurprijs or adres", async () => {
    const pdf = await render({
      resultaat: {
        ...RESULTAAT,
        maximale_huurprijs: null,
        huurprijsopslagen: [],
      },
      huidigeHuurprijs: null,
      adres: "",
      completed: true,
      fontFamily: "Helvetica",
    })

    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-")
  })
})
