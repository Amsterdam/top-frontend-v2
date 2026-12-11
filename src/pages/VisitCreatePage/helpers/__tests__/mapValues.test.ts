import dayjs from "dayjs"
import { describe, expect, it } from "vitest"
import type { FormValuesVisit } from "../../FormValuesVisit"
import { mapValues } from "../mapValues"

const VALUES: FormValuesVisit = {
  start_time: "",
  start_time_other: "",
  situation: "nobody_present",
  observations: [],
  suggest_next_visit: "",
  suggest_next_visit_description: "",
  can_next_visit_go_ahead: "",
  can_next_visit_go_ahead_description_yes: "",
  can_next_visit_go_ahead_description_no: "",
  personal_notes: "",
  description: "",
}

const today = dayjs().format("YYYY-M-D")

describe("mapValues: start_time", () => {
  it("sends the chosen time of Nu", () => {
    expect(mapValues({ ...VALUES, start_time: "10:15" }).start_time).toBe(
      `${today}T10:15`,
    )
  })

  it.each([
    ["14:30", "14:30"],
    ["9:30", "09:30"],
    ["930", "09:30"],
    ["14.30", "14:30"],
  ])("sends the other time %j as %j", (typed, sent) => {
    expect(
      mapValues({ ...VALUES, start_time: "other", start_time_other: typed })
        .start_time,
    ).toBe(`${today}T${sent}`)
  })

  it("sends null without a valid other time", () => {
    expect(
      mapValues({ ...VALUES, start_time: "other", start_time_other: "25:00" })
        .start_time,
    ).toBeNull()
  })
})
