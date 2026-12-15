import { Font } from "@react-pdf/renderer"
// TTF rather than the WOFF2 of @amsterdam/design-system-assets: react-pdf's font subsetter
// fails on WOFF2's compound glyphs (accented letters, "m²"). Copied from the Keuzewijzer
// Aardgasvrij, which converted them.
import amsterdamSansRegular from "@/assets/fonts/AmsterdamSans-Regular.ttf?url"
import amsterdamSansBold from "@/assets/fonts/AmsterdamSans-Bold.ttf?url"

export const AMSTERDAM_SANS = "Amsterdam Sans"
/** Built into every pdf reader, so it needs no loading. */
export const FALLBACK_FONT = "Helvetica"

let loading: Promise<void> | undefined

/**
 * Registers Amsterdam Sans with react-pdf and waits until it has loaded, so the pdf can fall
 * back to Helvetica when it doesn't (no connection, say). A failure isn't kept: the next
 * download tries again.
 */
export function loadAmsterdamSans(): Promise<void> {
  if (!loading) {
    Font.register({
      family: AMSTERDAM_SANS,
      fonts: [
        { src: amsterdamSansRegular, fontWeight: "normal" },
        { src: amsterdamSansBold, fontWeight: "bold" },
      ],
    })
    loading = Font.load({ fontFamily: AMSTERDAM_SANS }).catch(
      (error: unknown) => {
        loading = undefined
        throw error
      },
    )
  }
  return loading
}
