import { Path, Svg } from "@react-pdf/renderer"
// The logo for reports: variant 4 of the gemeente's logo (basis_variant_4_cmyk.eps), its
// paths taken over as they are. react-pdf can't embed an svg file, so its paths are drawn with
// react-pdf's own Svg, which keeps the logo sharp at any zoom.
import logoSvg from "@/assets/logo/gemeente-amsterdam-rapport.svg?raw"

const VIEWBOX = /viewBox="([^"]+)"/.exec(logoSvg)?.[1] ?? "0 0 469.871 340.19"
const [, , WIDTH, HEIGHT] = VIEWBOX.split(/\s+/).map(Number)

const PATHS = (logoSvg.match(/<path\b[^>]*>/g) ?? []).map((tag) => ({
  d: /\sd="([^"]+)"/.exec(tag)?.[1] ?? "",
  fill: /\sfill="([^"]+)"/.exec(tag)?.[1] ?? "#ec0000",
}))

/** The basisopmaak places the logo at 35% of its size. */
const SCALE = 0.35

export function PdfLogo() {
  return (
    <Svg
      viewBox={VIEWBOX}
      style={{ width: WIDTH * SCALE, height: HEIGHT * SCALE }}
    >
      {PATHS.map((path, index) => (
        <Path key={index} d={path.d} fill={path.fill} />
      ))}
    </Svg>
  )
}
