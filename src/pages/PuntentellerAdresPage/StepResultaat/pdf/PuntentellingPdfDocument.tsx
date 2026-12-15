import { createContext, useContext } from "react"
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import { formatDate } from "@/shared/dateFormatters"
import { formatPunten } from "@/shared/formatPunten"
import { HUURSEGMENTEN, huursegment } from "../berekening"
import {
  allRubrieken,
  formatEuro,
  formatRange,
  GEEN_PERCENTAGE_BIJ_NUL,
  huurprijsopslagBedragen,
  huurvergelijking,
  ONGELDIGE_HUIDIGE_HUURPRIJS,
  regelLabel,
} from "../resultaatTeksten"
import { AMSTERDAM_SANS, FALLBACK_FONT } from "./pdfFonts"
import { PdfLogo } from "./PdfLogo"

export type PuntentellingPdfProps = {
  resultaat: PuntentellerResultaat
  /** As it was saved, so the pdf matches the resultaat. */
  huidigeHuurprijs: unknown
  /** "Tjasker 78, 1035CT Amsterdam"; empty when unknown. */
  adres: string
  completed?: boolean
  /** The day the pdf is made, shown in it. */
  gemaaktOp: Date
  /** Amsterdam Sans unless it failed to load: then FALLBACK_FONT. */
  fontFamily?: string
}

/**
 * Text as the font can show it. Helvetica (the fallback) has no real minus sign (U+2212, see
 * formatPunten): it would drop it and turn -5 punten into 5. So there it's a hyphen.
 */
const TextForFont = createContext((text: string) => text)

const textForFont = (fontFamily: string) =>
  fontFamily === FALLBACK_FONT
    ? (text: string) => text.replace(/\u2212/g, "-")
    : (text: string) => text

// The layout of a "kort rapport zonder omslag" from the gemeente's Rapport instructie
// basisopmaak (2023), measured in mm from the top left of the A4. Its font, Corbel, is replaced
// by Amsterdam Sans, the gemeente's current one.
const mm = (value: number) => (value * 72) / 25.4
const TEXT_LEFT = mm(31)
const TEXT_RIGHT = mm(210 - 181)
/** One witregel: the line height of the text, 14 pt. */
const WITREGEL = 14

function createStyles(fontFamily: string) {
  // Helvetica has its bold as a font of its own; Amsterdam Sans is registered with weights.
  const bold =
    fontFamily === FALLBACK_FONT
      ? { fontFamily: "Helvetica-Bold" }
      : { fontFamily, fontWeight: "bold" as const }
  const lineHeight = (pt: number) => `${pt}pt`

  return StyleSheet.create({
    page: {
      // The text starts at 47 mm on every page but the first (see title) and ends at 270 mm.
      paddingTop: mm(47),
      paddingBottom: mm(297 - 270),
      paddingLeft: TEXT_LEFT,
      paddingRight: TEXT_RIGHT,
      fontFamily,
      fontSize: 10.5,
      // No lineHeight here: on the Page it hides the page numbers (react-pdf's render Text).
      color: "#000000",
    },
    logo: { position: "absolute", top: mm(8), left: mm(12.5) },
    // "Versie en datum": the status and the date, top right on the first page.
    versie: { position: "absolute", top: mm(11), left: mm(145) },
    // "Afzender en titel" on the following pages (the title in 1 line, at most 105 mm), with
    // the versie en datum at 145 mm.
    header: { position: "absolute" },
    headerAfzender: { left: TEXT_LEFT, right: mm(210 - 31 - 105) },
    headerVersie: { left: mm(145), right: TEXT_RIGHT },
    small: { fontSize: 8.5, lineHeight: lineHeight(12) },
    // Rapporttitel at 56 mm on the first page; the page starts its text at 47.
    title: {
      ...bold,
      fontSize: 21,
      lineHeight: lineHeight(28),
      marginTop: mm(56 - 47),
    },
    // Ondertitel: the adres, after a witregel.
    subtitle: { ...bold, fontSize: 11, lineHeight: lineHeight(WITREGEL) },
    bold,
    text: { lineHeight: lineHeight(WITREGEL) },
    // Paragraaf: 4 witregels after the title, 2 before every next one, 1 after.
    paragraaf: {
      ...bold,
      fontSize: 13,
      lineHeight: lineHeight(WITREGEL),
      marginTop: 2 * WITREGEL,
      marginBottom: WITREGEL,
    },
    firstParagraaf: { marginTop: 4 * WITREGEL },
    // Tabel: figuurkop and kolomkopjes 9 pt bold, the rows 9 pt, the numbers right-aligned.
    figuurkop: {
      ...bold,
      fontSize: 9,
      lineHeight: lineHeight(WITREGEL),
      marginTop: 2 * WITREGEL,
    },
    tabel: { fontSize: 9 },
    tabelRij: { flexDirection: "row", minHeight: WITREGEL },
    kolomkopjes: {
      ...bold,
      flexDirection: "row",
      borderBottomWidth: 0.5,
      borderBottomColor: "#000000",
    },
    totaalRij: {
      ...bold,
      flexDirection: "row",
      borderTopWidth: 0.5,
      borderTopColor: "#000000",
    },
    cel: { flex: 1, paddingRight: 12, lineHeight: lineHeight(WITREGEL) },
    getal: { textAlign: "right", lineHeight: lineHeight(WITREGEL) },
    // Paginacijfer: 10.5 pt, right-aligned at 181 mm, on the line at 282 mm.
    paginacijfer: {
      position: "absolute",
      top: mm(282) - 10.5,
      left: TEXT_LEFT,
      right: TEXT_RIGHT,
      textAlign: "right",
    },
  })
}

type Styles = ReturnType<typeof createStyles>
type Rij = { label: string; value: string; bold?: boolean }

/**
 * A table as the basisopmaak has it: kolomkopjes over a line, the rows, and a totaal under a
 * line. It stays on one page.
 */
function Tabel({
  figuurkop,
  kolommen,
  rijen,
  totaal,
  styles,
  style,
}: {
  figuurkop?: string
  kolommen: [string, string]
  rijen: Rij[]
  totaal?: Rij
  styles: Styles
  style?: { marginTop: number }
}) {
  const text = useContext(TextForFont)
  return (
    <View style={[styles.tabel, style ?? {}]} wrap={false}>
      {figuurkop && <Text style={styles.figuurkop}>{figuurkop}</Text>}
      <View style={styles.kolomkopjes}>
        <Text style={styles.cel}>{kolommen[0]}</Text>
        <Text style={styles.getal}>{kolommen[1]}</Text>
      </View>
      {rijen.map((rij, index) => (
        <View key={index} style={styles.tabelRij}>
          <Text style={rij.bold ? [styles.cel, styles.bold] : styles.cel}>
            {text(rij.label)}
          </Text>
          <Text style={rij.bold ? [styles.getal, styles.bold] : styles.getal}>
            {text(rij.value)}
          </Text>
        </View>
      ))}
      {totaal && (
        <View style={styles.totaalRij}>
          <Text style={styles.cel}>{text(totaal.label)}</Text>
          <Text style={styles.getal}>{text(totaal.value)}</Text>
        </View>
      )}
    </View>
  )
}

/** The puntentotaal with its huursegment, and the huursegmenten. */
function Puntentelling({
  resultaat,
  styles,
}: {
  resultaat: PuntentellerResultaat
  styles: Styles
}) {
  const segment = huursegment(resultaat.totaal_punten)
  const text = useContext(TextForFont)
  return (
    <View wrap={false}>
      <Text style={[styles.paragraaf, styles.firstParagraaf]}>
        Puntentelling
      </Text>
      <Text style={styles.text}>
        Deze woning heeft{" "}
        <Text style={styles.bold}>
          {text(formatPunten(resultaat.totaal_punten))} punten
        </Text>{" "}
        en valt in de{" "}
        <Text style={styles.bold}>{segment.name.toLowerCase()}</Text> (
        {formatRange(segment)}).
      </Text>
      <Tabel
        kolommen={["Huursegment", "Punten"]}
        rijen={HUURSEGMENTEN.map((s) => ({
          label: s.name,
          // "Punten" is in the kolomkopje already.
          value:
            s.to === Infinity ? `${s.from} of meer` : `${s.from} t/m ${s.to}`,
          bold: s === segment,
        }))}
        styles={styles}
        style={{ marginTop: WITREGEL }}
      />
    </View>
  )
}

function Huurprijs({
  resultaat,
  huidigeHuurprijs,
  styles,
}: {
  resultaat: PuntentellerResultaat
  huidigeHuurprijs: unknown
  styles: Styles
}) {
  const huurprijs = resultaat.maximale_huurprijs
  const vergelijking = huurvergelijking(resultaat, huidigeHuurprijs)
  const opslagen = huurprijsopslagBedragen(resultaat)

  return (
    <View>
      <View wrap={false}>
        <Text style={styles.paragraaf}>Maximale huurprijs</Text>
        {huurprijs ? (
          <Text style={styles.text}>
            De maximale huurprijs is{" "}
            <Text style={styles.bold}>
              {formatEuro(huurprijs.met_opslagen)} per maand
            </Text>
            , volgens de huurprijstabel van{" "}
            {formatDate(huurprijs.prijspeil, "D MMMM YYYY")}.
          </Text>
        ) : (
          <Text style={styles.text}>
            Er is geen maximale huurprijs beschikbaar. Een vergelijking is niet
            mogelijk.
          </Text>
        )}
      </View>

      {huurprijs && opslagen.length > 0 && (
        <Tabel
          figuurkop="Opbouw maximale huurprijs"
          kolommen={["Onderdeel", "Per maand"]}
          rijen={[
            {
              label: `Basishuurprijs (${formatPunten(resultaat.totaal_punten)} punten)`,
              value: formatEuro(huurprijs.bedrag),
            },
            ...opslagen.map(({ naam, procent, bedrag }) => ({
              label: `Opslag ${naam} (${formatPunten(procent)}%)`,
              value: `+ ${formatEuro(bedrag)}`,
            })),
          ]}
          totaal={{
            label: "Totaal per maand",
            value: formatEuro(huurprijs.met_opslagen),
          }}
          styles={styles}
        />
      )}

      {vergelijking && (
        <View wrap={false} style={{ marginTop: WITREGEL }}>
          {vergelijking.isOngeldig ? (
            <Text style={styles.text}>{ONGELDIGE_HUIDIGE_HUURPRIJS}</Text>
          ) : (
            <>
              <Text style={styles.text}>
                De huidige huurprijs is{" "}
                <Text style={styles.bold}>
                  {formatEuro(vergelijking.huidige)} per maand
                </Text>
                .
              </Text>
              {vergelijking.verschilTekst && (
                <Text style={styles.text}>{vergelijking.verschilTekst}</Text>
              )}
              {vergelijking.isMaximaleNul && (
                <Text style={styles.text}>{GEEN_PERCENTAGE_BIJ_NUL}</Text>
              )}
            </>
          )}
        </View>
      )}
    </View>
  )
}

function Puntenopbouw({
  resultaat,
  styles,
}: {
  resultaat: PuntentellerResultaat
  styles: Styles
}) {
  return (
    <View wrap={false}>
      <Text style={styles.paragraaf}>Puntenopbouw</Text>
      <Tabel
        kolommen={["Rubriek", "Punten"]}
        rijen={allRubrieken(resultaat).map((rubriek) => ({
          label: rubriek.naam,
          value: formatPunten(rubriek.punten),
        }))}
        totaal={{
          label: "Totaal",
          value: formatPunten(resultaat.totaal_punten),
        }}
        styles={styles}
      />
    </View>
  )
}

/** Every rubriek with its regels, as on the resultaat-stap; one without regels is left out. */
function Berekening({
  resultaat,
  styles,
}: {
  resultaat: PuntentellerResultaat
  styles: Styles
}) {
  const rubrieken = allRubrieken(resultaat).filter(
    (rubriek) => rubriek.regels.length > 0,
  )
  return (
    <View>
      <Text style={styles.paragraaf} minPresenceAhead={80}>
        Berekening
      </Text>
      {rubrieken.map((rubriek, index) => (
        <Tabel
          key={`${rubriek.naam}-${index}`}
          kolommen={[rubriek.naam, "Punten"]}
          rijen={rubriek.regels.map((regel) => ({
            label: regelLabel(regel),
            value: formatPunten(regel.punten),
          }))}
          totaal={{ label: "Subtotaal", value: formatPunten(rubriek.punten) }}
          styles={styles}
          style={{ marginTop: index === 0 ? 0 : WITREGEL }}
        />
      ))}
      <Tabel
        kolommen={["Totaal", `${formatPunten(resultaat.totaal_punten)} punten`]}
        rijen={[]}
        styles={styles}
        style={{ marginTop: 2 * WITREGEL }}
      />
    </View>
  )
}

/**
 * One line of the header of the following pages. A Text of its own per line, with left and right:
 * react-pdf sizes a fixed Text by what it renders on the first page (nothing here), so one with
 * more lines would be cut to one.
 */
function KopRegel({
  regel,
  kolom,
  text,
  styles,
}: {
  regel: number
  kolom: "afzender" | "versie"
  text: string
  styles: Styles
}) {
  return (
    <Text
      style={[
        styles.small,
        styles.header,
        kolom === "afzender" ? styles.headerAfzender : styles.headerVersie,
        { top: mm(11) + regel * 12 },
      ]}
      fixed
      render={({ pageNumber }) => (pageNumber > 1 ? text : "")}
    />
  )
}

/**
 * The resultaat-stap as a pdf: the puntentotaal with its huursegment, the maximale (and
 * huidige) huurprijs, the puntenopbouw and the berekening.
 */
export function PuntentellingPdfDocument({
  resultaat,
  huidigeHuurprijs,
  adres,
  completed,
  gemaaktOp,
  fontFamily = AMSTERDAM_SANS,
}: PuntentellingPdfProps) {
  const styles = createStyles(fontFamily)
  const title = `Puntentelling${adres ? ` ${adres}` : ""}`
  const status = completed ? "Definitief" : "Concept"
  const datum = formatDate(gemaaktOp, "D MMMM YYYY") ?? ""

  return (
    <TextForFont.Provider value={textForFont(fontFamily)}>
      <Document title={title} author="Gemeente Amsterdam" language="nl">
        <Page size="A4" style={styles.page} wrap>
          {/* Only on the first page: the logo, and the status and date top right. */}
          <View style={styles.logo}>
            <PdfLogo />
          </View>
          <View style={[styles.versie, styles.small]}>
            <Text>{status}</Text>
            <Text>{datum}</Text>
          </View>

          <Text style={styles.title}>Puntentelling</Text>
          {adres && (
            <Text style={[styles.subtitle, { marginTop: WITREGEL }]}>
              {adres}
            </Text>
          )}

          <Puntentelling resultaat={resultaat} styles={styles} />
          <Huurprijs
            resultaat={resultaat}
            huidigeHuurprijs={huidigeHuurprijs}
            styles={styles}
          />
          <Puntenopbouw resultaat={resultaat} styles={styles} />
          <Berekening resultaat={resultaat} styles={styles} />

          {/* On the following pages: afzender and title, with the status and date. */}
          <KopRegel
            regel={0}
            kolom="afzender"
            text="Gemeente Amsterdam"
            styles={styles}
          />
          {/* Right under it: the basisopmaak's witregel separates the afdeling, which there's
              none of here, from the title. */}
          <KopRegel regel={1} kolom="afzender" text={title} styles={styles} />
          <KopRegel regel={0} kolom="versie" text={status} styles={styles} />
          <KopRegel regel={1} kolom="versie" text={datum} styles={styles} />
          <Text
            style={styles.paginacijfer}
            fixed
            render={({ pageNumber }) => `${pageNumber}`}
          />
        </Page>
      </Document>
    </TextForFont.Provider>
  )
}
