import { describe, expect, it } from "vitest"
import {
  decimalError,
  huurprijsError,
  INVALID_HUURPRIJS_MESSAGE,
  THOUSANDS_SEPARATOR_MESSAGE,
  toInputValue,
  toNumber,
  wholeNumberError,
  withDecimalComma,
} from "../decimal"

describe("toNumber", () => {
  it.each([
    ["12,5", 12.5],
    ["12.5", 12.5],
    [",5", 0.5],
    [12.5, 12.5],
    ["", null],
    [null, null],
    ["abc", null],
    ["1.250,50", null],
  ])("reads %j as %j", (value, expected) => {
    expect(toNumber(value)).toBe(expected)
  })
})

describe("toInputValue", () => {
  it.each([
    [12.5, "12,5"],
    [0, "0"],
    ["12.5", "12.5"],
    [null, ""],
    [Number.NaN, ""],
  ])("shows %j as %j", (value, expected) => {
    expect(toInputValue(value)).toBe(expected)
  })
})

describe("withDecimalComma", () => {
  it.each([
    ["3.5", "3,5"],
    ["3,5", "3,5"],
    ["725.50", "725,50"],
    ["12", "12"],
    ["", ""],
    ["1.250", "1.250"],
    ["a.b", "a.b"],
  ])("turns %j into %j", (text, expected) => {
    expect(withDecimalComma(text)).toBe(expected)
  })
})

describe("decimalError", () => {
  it.each([null, "", "0", "12", "12,", ",5", "12,5", "12.55", 12.5, 1.131])(
    "accepts %j",
    (value) => {
      expect(decimalError(value, "Lengte")).toBeUndefined()
    },
  )

  it.each([
    ["abc", "Lengte: vul een getal in, bijvoorbeeld 12,5."],
    ["1e5", "Lengte: vul een getal in, bijvoorbeeld 12,5."],
    [",", "Lengte: vul een getal in, bijvoorbeeld 12,5."],
    ["1.250,50", "Lengte: vul een getal in, bijvoorbeeld 12,5."],
    ["-3,5", "Lengte: vul een getal van 0 of hoger in."],
    ["3,555", "Lengte: vul maximaal 2 cijfers achter de komma in."],
  ])("refuses %j", (value, message) => {
    expect(decimalError(value, "Lengte")).toBe(message)
  })
})

describe("huurprijsError", () => {
  it.each([null, "", "0", "1250", "725,50", "725.5", 725.5])(
    "accepts %j",
    (value) => {
      expect(huurprijsError(value)).toBeUndefined()
    },
  )

  it.each([
    ["1.250", THOUSANDS_SEPARATOR_MESSAGE],
    ["1,250", THOUSANDS_SEPARATOR_MESSAGE],
    ["1.250,50", THOUSANDS_SEPARATOR_MESSAGE],
    [
      "1250,505",
      "Huidige huurprijs: vul maximaal 2 cijfers achter de komma in.",
    ],
    ["-1", INVALID_HUURPRIJS_MESSAGE],
    ["abc", INVALID_HUURPRIJS_MESSAGE],
  ])("refuses %j", (value, message) => {
    expect(huurprijsError(value)).toBe(message)
  })
})

describe("wholeNumberError", () => {
  it.each([null, "", "350000", 350000])("accepts %j", (value) => {
    expect(wholeNumberError(value, "WOZ-waarde")).toBeUndefined()
  })

  it.each(["350.000", "350,000", "-1", "abc"])("refuses %j", (value) => {
    expect(wholeNumberError(value, "WOZ-waarde")).toBe(
      "WOZ-waarde: vul alleen cijfers in, zonder punt of komma.",
    )
  })
})
