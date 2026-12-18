import { describe, it, expect } from "vitest"
import { appendDictation } from "../appendDictation"

describe("appendDictation", () => {
  it("capitalises text dictated into an empty field", () => {
    expect(appendDictation("", "bewoner niet thuis")).toBe("Bewoner niet thuis")
  })

  it("appends with a space and keeps lowercase mid-sentence", () => {
    expect(appendDictation("Bewoner", "niet thuis")).toBe("Bewoner niet thuis")
  })

  it("starts a new sentence after a full stop", () => {
    expect(appendDictation("Niet thuis. ", "buurman gesproken")).toBe(
      "Niet thuis. Buurman gesproken",
    )
  })

  it("ignores empty dictation", () => {
    expect(appendDictation("Tekst", "  ")).toBe("Tekst")
  })
})
