import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  draftKey,
  listDrafts,
  readDraft,
  removeAllDrafts,
  removeDraft,
  writeDraft,
} from "../puntentellingDraft"

const VALUES = { bouwjaar: 1990 } as GebruikersinvoerFormValues

describe("puntentellingDraft", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("keys a new puntentelling apart from saved ones", () => {
    expect(draftKey("abc", undefined)).toBe(
      "top-puntentelling-concept:abc:nieuw",
    )
    expect(draftKey("abc", 12)).toBe("top-puntentelling-concept:abc:12")
  })

  it("reads back what was written, with the time it was written", () => {
    vi.useFakeTimers({ now: new Date("2026-12-08T14:32:00Z") })

    expect(writeDraft(draftKey("abc"), VALUES)).toBe(true)

    expect(readDraft(draftKey("abc"))).toEqual({
      savedAt: "2026-12-08T14:32:00.000Z",
      values: VALUES,
    })
  })

  it("has none for a key that wasn't written, or was removed", () => {
    expect(readDraft(draftKey("abc"))).toBeNull()

    writeDraft(draftKey("abc"), VALUES)
    removeDraft(draftKey("abc"))

    expect(readDraft(draftKey("abc"))).toBeNull()
  })

  it("drops a draft older than 7 days", () => {
    vi.useFakeTimers({ now: new Date("2026-12-01T10:00:00Z") })
    writeDraft(draftKey("abc"), VALUES)

    vi.setSystemTime(new Date("2026-12-08T09:59:00Z"))
    expect(readDraft(draftKey("abc"))).not.toBeNull()

    vi.setSystemTime(new Date("2026-12-08T10:00:00Z"))
    expect(readDraft(draftKey("abc"))).toBeNull()
    expect(window.localStorage.getItem(draftKey("abc"))).toBeNull()
  })

  it("drops what it can't read", () => {
    window.localStorage.setItem(draftKey("abc"), "{niet geldig")
    window.localStorage.setItem(draftKey("def"), JSON.stringify({ values: {} }))

    expect(readDraft(draftKey("abc"))).toBeNull()
    expect(readDraft(draftKey("def"))).toBeNull()
    expect(window.localStorage.length).toBe(0)
  })

  it("says so when storing fails", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError")
    })

    expect(writeDraft(draftKey("abc"), VALUES)).toBe(false)
  })

  it("lists the address's drafts, newest first", () => {
    vi.useFakeTimers({ now: new Date("2026-12-08T10:00:00Z") })
    writeDraft(draftKey("abc", 12), VALUES)
    vi.setSystemTime(new Date("2026-12-08T11:00:00Z"))
    writeDraft(draftKey("abc"), VALUES)
    writeDraft(draftKey("abcd"), VALUES)

    expect(listDrafts("abc")).toEqual([
      { puntentellingId: undefined, savedAt: "2026-12-08T11:00:00.000Z" },
      { puntentellingId: 12, savedAt: "2026-12-08T10:00:00.000Z" },
    ])
  })

  it("removes all drafts, and nothing else, on logout", () => {
    writeDraft(draftKey("abc"), VALUES)
    writeDraft(draftKey("def", 3), VALUES)
    window.localStorage.setItem("oidc.user", "blijft")

    removeAllDrafts()

    expect(listDrafts("abc")).toEqual([])
    expect(listDrafts("def")).toEqual([])
    expect(window.localStorage.getItem("oidc.user")).toBe("blijft")
  })
})
