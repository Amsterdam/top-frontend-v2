import dayjs from "dayjs"
import "dayjs/locale/nl"
import { describe, expect, it } from "vitest"
import { renderValue } from "../renderValue"

// The app sets the Dutch locale in App.tsx, which these tests don't render.
dayjs.locale("nl")

describe("a value in the history of a case", () => {
  it("shows a date with the Dutch names of the day and the month", () => {
    expect(renderValue("2026-10-12", "date")).toBe("Maandag 12 oktober 2026")
    expect(renderValue("2026-10-12T14:05:00+02:00", "date")).toBe(
      "Maandag 12 oktober 2026",
    )
  })
})
