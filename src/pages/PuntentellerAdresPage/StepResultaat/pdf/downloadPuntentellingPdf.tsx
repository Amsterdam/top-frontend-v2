import type { ReactElement } from "react"
import type { DocumentProps } from "@react-pdf/renderer"
import { formatDate } from "@/shared/dateFormatters"
import type { PuntentellingPdfProps } from "./PuntentellingPdfDocument"

type Options = Omit<PuntentellingPdfProps, "gemaaktOp" | "fontFamily">

/** "puntentelling-tjasker-78-1035ct-2026-12-15.pdf"; without the adres when it's unknown. */
export function pdfFileName(adres: string, gemaaktOp: Date) {
  const slug = adres
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return ["puntentelling", slug, formatDate(gemaaktOp, "YYYY-MM-DD")]
    .filter(Boolean)
    .join("-")
    .concat(".pdf")
}

/**
 * Makes the pdf of a puntentelling and downloads it. react-pdf (large) is only loaded here,
 * on the first download, so it doesn't slow down the app.
 */
export async function downloadPuntentellingPdf(options: Options) {
  const [
    { pdf },
    { PuntentellingPdfDocument },
    { loadAmsterdamSans, FALLBACK_FONT },
  ] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./PuntentellingPdfDocument"),
    import("./pdfFonts"),
  ])

  // The pdf is made all the same without Amsterdam Sans, in Helvetica.
  let fontFamily: string | undefined
  try {
    await loadAmsterdamSans()
  } catch (error) {
    console.error("Amsterdam Sans couldn't be loaded, using Helvetica:", error)
    fontFamily = FALLBACK_FONT
  }

  const gemaaktOp = new Date()
  const document = (
    <PuntentellingPdfDocument
      {...options}
      gemaaktOp={gemaaktOp}
      fontFamily={fontFamily}
    />
  ) as ReactElement<DocumentProps>
  const blob = await pdf(document).toBlob()

  const url = URL.createObjectURL(blob)
  const link = window.document.createElement("a")
  link.href = url
  link.download = pdfFileName(options.adres, gemaaktOp)
  window.document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
