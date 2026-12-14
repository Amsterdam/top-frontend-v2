import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  storedChangesKey,
  listStoredChanges,
  readStoredChanges,
  removeAllStoredChanges,
  removeStoredChanges,
  storeChanges,
} from "../storedChanges"

const VALUES = { bouwjaar: 1990 } as GebruikersinvoerFormValues

describe("storedChanges", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("keys a new puntentelling apart from saved ones", () => {
    expect(storedChangesKey("abc", undefined)).toBe(
      "top-puntentelling-wijzigingen:abc:nieuw",
    )
    expect(storedChangesKey("abc", 12)).toBe(
      "top-puntentelling-wijzigingen:abc:12",
    )
  })

  it("reads back what was written, with the time it was written", () => {
    vi.useFakeTimers({ now: new Date("2026-12-08T14:32:00Z") })

    expect(storeChanges(storedChangesKey("abc"), VALUES)).toBe(true)

    expect(readStoredChanges(storedChangesKey("abc"))).toEqual({
      savedAt: "2026-12-08T14:32:00.000Z",
      values: VALUES,
    })
  })

  it("has none for a key that wasn't written, or was removed", () => {
    expect(readStoredChanges(storedChangesKey("abc"))).toBeNull()

    storeChanges(storedChangesKey("abc"), VALUES)
    removeStoredChanges(storedChangesKey("abc"))

    expect(readStoredChanges(storedChangesKey("abc"))).toBeNull()
  })

  it("drops stored changes older than 7 days", () => {
    vi.useFakeTimers({ now: new Date("2026-12-01T10:00:00Z") })
    storeChanges(storedChangesKey("abc"), VALUES)

    vi.setSystemTime(new Date("2026-12-08T09:59:00Z"))
    expect(readStoredChanges(storedChangesKey("abc"))).not.toBeNull()

    vi.setSystemTime(new Date("2026-12-08T10:00:00Z"))
    expect(readStoredChanges(storedChangesKey("abc"))).toBeNull()
    expect(window.localStorage.getItem(storedChangesKey("abc"))).toBeNull()
  })

  it("drops what it can't read", () => {
    window.localStorage.setItem(storedChangesKey("abc"), "{niet geldig")
    window.localStorage.setItem(
      storedChangesKey("def"),
      JSON.stringify({ values: {} }),
    )

    expect(readStoredChanges(storedChangesKey("abc"))).toBeNull()
    expect(readStoredChanges(storedChangesKey("def"))).toBeNull()
    expect(window.localStorage.length).toBe(0)
  })

  it("says so when storing fails", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError")
    })

    expect(storeChanges(storedChangesKey("abc"), VALUES)).toBe(false)
  })

  it("lists the address's stored changes, newest first", () => {
    vi.useFakeTimers({ now: new Date("2026-12-08T10:00:00Z") })
    storeChanges(storedChangesKey("abc", 12), VALUES)
    vi.setSystemTime(new Date("2026-12-08T11:00:00Z"))
    storeChanges(storedChangesKey("abc"), VALUES)
    storeChanges(storedChangesKey("abcd"), VALUES)

    expect(listStoredChanges("abc")).toEqual([
      { puntentellingId: undefined, savedAt: "2026-12-08T11:00:00.000Z" },
      { puntentellingId: 12, savedAt: "2026-12-08T10:00:00.000Z" },
    ])
  })

  it("removes all stored changes, and nothing else, on logout", () => {
    storeChanges(storedChangesKey("abc"), VALUES)
    storeChanges(storedChangesKey("def", 3), VALUES)
    window.localStorage.setItem("oidc.user", "blijft")

    removeAllStoredChanges()

    expect(listStoredChanges("abc")).toEqual([])
    expect(listStoredChanges("def")).toEqual([])
    expect(window.localStorage.getItem("oidc.user")).toBe("blijft")
  })
})
