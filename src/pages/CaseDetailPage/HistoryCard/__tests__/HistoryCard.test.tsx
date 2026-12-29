import { cleanup, render, screen } from "@testing-library/react"
import dayjs from "dayjs"
import "dayjs/locale/nl"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import HistoryCard from "../HistoryCard"

// The app sets the Dutch locale in App.tsx, which these tests don't render.
dayjs.locale("nl")

type Query = { data?: unknown[]; isPending: boolean; isError: boolean }
let query: Query

vi.mock("@/api/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/hooks")>()),
  useCaseEvents: () => query,
}))

const event = (id: number, type: string, values: object = {}) => ({
  id,
  type,
  case: 12,
  date_created: `2026-10-0${id}T10:00:00Z`,
  event_values: values,
  event_variables: {},
})

const loaded = (data: unknown[]): Query => ({
  data,
  isPending: false,
  isError: false,
})

const expandedStates = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-expanded"))

describe("HistoryCard", () => {
  beforeEach(() => {
    query = loaded([
      event(1, "CASE", { reason: "Melding" }),
      event(2, "SCHEDULE"),
      event(3, "VISIT"),
      event(4, "DEBRIEFING"),
      event(5, "EXTERNAL_TEAM_REPORT", { reporter_team_name: "Team B&B" }),
    ])
  })

  afterEach(cleanup)

  it("shows all events, the latest first and only that one open", () => {
    render(<HistoryCard caseId={12} />)

    // The step's status ("Bezig: ", "Klaar: ") precedes its title for screen readers.
    const steps = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent?.replace(/^(Bezig|Klaar): /, ""))
    expect(steps).toEqual([
      "Zaakhistorie",
      "Melding Extern Team",
      "Debrief",
      "Bezoek",
      "Bezoek ingepland",
      "Aanleiding",
    ])
    expect(expandedStates()).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
    ])
    expect(screen.getByText("Team B&B")).toBeTruthy()
  })

  it("groups consecutive events of the same type", () => {
    query = loaded([event(1, "CASE"), event(2, "VISIT"), event(3, "VISIT")])
    render(<HistoryCard caseId={12} />)

    expect(screen.getByText("Bezoek (2/2)")).toBeTruthy()
    expect(expandedStates()).toEqual(["true", "false"])
  })

  it("shows a readable date for 'Huisbezoek vanaf'", () => {
    query = loaded([
      event(1, "SCHEDULE", { visit_from_datetime: "2026-10-12T10:00:00Z" }),
    ])
    render(<HistoryCard caseId={12} />)

    expect(screen.getByText("Maandag 12 oktober 2026")).toBeTruthy()
  })

  it("says so when there is no history", () => {
    query = loaded([])
    render(<HistoryCard caseId={12} />)

    expect(screen.getByText("Er is nog geen zaakhistorie.")).toBeTruthy()
  })

  it("says so when the history could not be fetched", () => {
    query = { isPending: false, isError: true }
    render(<HistoryCard caseId={12} />)

    expect(
      screen.getByText("Zaakhistorie kon niet worden opgehaald."),
    ).toBeTruthy()
  })
})
