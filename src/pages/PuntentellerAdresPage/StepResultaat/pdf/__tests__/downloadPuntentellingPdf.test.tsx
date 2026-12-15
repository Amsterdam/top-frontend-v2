import type { ReactElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mockToBlob = vi.fn()
const mockPdf = vi.fn<
  (document: ReactElement) => { toBlob: typeof mockToBlob }
>(() => ({ toBlob: mockToBlob }))
const mockLoadAmsterdamSans = vi.fn()
const MockDocument = vi.fn(() => null)

vi.mock("@react-pdf/renderer", () => ({ pdf: mockPdf }))
vi.mock("../PuntentellingPdfDocument", () => ({
  PuntentellingPdfDocument: MockDocument,
}))
vi.mock("../pdfFonts", () => ({
  loadAmsterdamSans: mockLoadAmsterdamSans,
  FALLBACK_FONT: "Helvetica",
}))

const { downloadPuntentellingPdf, pdfFileName } =
  await import("../downloadPuntentellingPdf")

const RESULTAAT = {
  totaal_punten: 142,
  rubrieken: [],
} as unknown as PuntentellerResultaat

const documentProps = () =>
  (mockPdf.mock.calls[0][0] as ReactElement<Record<string, unknown>>).props

describe("pdfFileName", () => {
  const gemaaktOp = new Date(2026, 11, 15)

  it("names the pdf after the adres and the date", () => {
    expect(pdfFileName("Tjasker 78, 1035CT", gemaaktOp)).toBe(
      "puntentelling-tjasker-78-1035ct-2026-12-15.pdf",
    )
  })

  it("leaves out accents and other characters a file name can't have", () => {
    expect(pdfFileName("Église-straat 1/H (achter)", gemaaktOp)).toBe(
      "puntentelling-eglise-straat-1-h-achter-2026-12-15.pdf",
    )
  })

  it("leaves out the adres when it's unknown", () => {
    expect(pdfFileName("", gemaaktOp)).toBe("puntentelling-2026-12-15.pdf")
  })
})

describe("downloadPuntentellingPdf", () => {
  const blob = new Blob(["%PDF"], { type: "application/pdf" })
  const options = {
    resultaat: RESULTAAT,
    huidigeHuurprijs: "1205.23",
    adres: "Tjasker 78, 1035CT",
    completed: false,
  }
  let click: ReturnType<typeof vi.spyOn>
  let downloadedAs: string | undefined

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 15, 10))
    mockPdf.mockClear()
    MockDocument.mockClear()
    mockToBlob.mockReset().mockResolvedValue(blob)
    mockLoadAmsterdamSans.mockReset().mockResolvedValue(undefined)
    // jsdom has no object urls.
    URL.createObjectURL = vi.fn(() => "blob:pdf")
    URL.revokeObjectURL = vi.fn()
    downloadedAs = undefined
    click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedAs = this.download
        expect(this.href).toBe("blob:pdf")
        expect(this.isConnected).toBe(true)
      })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("makes the pdf in Amsterdam Sans and downloads it", async () => {
    await downloadPuntentellingPdf(options)

    expect(mockLoadAmsterdamSans).toHaveBeenCalled()
    expect(documentProps()).toEqual({
      ...options,
      gemaaktOp: new Date(2026, 11, 15, 10),
      fontFamily: undefined,
    })
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    expect(click).toHaveBeenCalledTimes(1)
    expect(downloadedAs).toBe("puntentelling-tjasker-78-1035ct-2026-12-15.pdf")
    expect(document.querySelector("a[download]")).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:pdf")
  })

  it("makes the pdf in Helvetica when Amsterdam Sans can't be loaded", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    mockLoadAmsterdamSans.mockRejectedValue(new Error("offline"))

    await downloadPuntentellingPdf(options)

    expect(consoleError).toHaveBeenCalled()
    expect(documentProps().fontFamily).toBe("Helvetica")
    expect(click).toHaveBeenCalledTimes(1)
  })

  it("downloads nothing when the pdf can't be made", async () => {
    mockToBlob.mockRejectedValue(new Error("kapot"))

    await expect(downloadPuntentellingPdf(options)).rejects.toThrow("kapot")
    expect(click).not.toHaveBeenCalled()
  })
})
