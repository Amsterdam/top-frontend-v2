import { describe, expect, it } from "vitest"
import { formatTimeInput, parseTime } from "../time"

describe("parseTime", () => {
  it.each([
    ["14:30", "14:30"],
    ["00:00", "00:00"],
    ["23:59", "23:59"],
    ["9:30", "09:30"],
    ["1430", "14:30"],
    ["930", "09:30"],
    ["143", "01:43"],
    ["14.30", "14:30"],
    ["14,30", "14:30"],
    [" 14:30 ", "14:30"],
  ])("accepts %j as %j", (input, expected) => {
    expect(parseTime(input)).toBe(expected)
  })

  it.each([
    "",
    "24:00",
    "12:60",
    "14:3",
    "14:",
    "14300",
    "-1:30",
    "ab:cd",
    "14:30:00",
  ])("rejects %j", (input) => {
    expect(parseTime(input)).toBeNull()
  })

  it("rejects null and undefined", () => {
    expect(parseTime(null)).toBeNull()
    expect(parseTime(undefined)).toBeNull()
  })
})

describe("formatTimeInput", () => {
  it("adds the colon after a two-digit hour", () => {
    expect(formatTimeInput("14", "1")).toBe("14:")
    expect(formatTimeInput("09", "0")).toBe("09:")
  })

  it("splits two digits that can't be an hour", () => {
    expect(formatTimeInput("93", "9")).toBe("9:3")
  })

  it("leaves a single digit and a partial time alone", () => {
    expect(formatTimeInput("1", "")).toBe("1")
    expect(formatTimeInput("14:3", "14:")).toBe("14:3")
  })

  it("turns a typed dot or comma into a colon", () => {
    expect(formatTimeInput("9.", "9")).toBe("9:")
    expect(formatTimeInput("14:.", "14:")).toBe("14:")
    expect(formatTimeInput("14,30", "")).toBe("14:30")
  })

  it("doesn't add a second colon", () => {
    expect(formatTimeInput("14::", "14:")).toBe("14:")
  })

  it("lets backspace remove the colon", () => {
    expect(formatTimeInput("14", "14:")).toBe("14")
  })

  it("formats a pasted time without separator", () => {
    expect(formatTimeInput("1430", "")).toBe("14:30")
    expect(formatTimeInput("2530", "")).toBe("2530")
  })
})
