import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { FormProvider } from "@amsterdam/ee-ads-rhf"
import { useForm } from "react-hook-form"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FormValuesVisit } from "../FormValuesVisit"
import StepSituation from "../StepSituation/StepSituation"

function Harness({ onNextStep }: { onNextStep: () => void }) {
  // The same mode as VisitCreatePage, which validates on every change.
  const form = useForm<FormValuesVisit>({
    mode: "onChange",
    defaultValues: {
      start_time: "other",
      start_time_other: "",
      situation: "nobody_present",
    },
  })
  return (
    <FormProvider form={form} onSubmit={vi.fn()}>
      <StepSituation onNextStep={onNextStep} />
    </FormProvider>
  )
}

const input = () =>
  screen.getByRole("textbox", { name: "Andere starttijd" }) as HTMLInputElement

/** Types the value one character at a time, like a keyboard. */
const type = (value: string) => {
  for (const char of value) {
    fireEvent.change(input(), { target: { value: input().value + char } })
  }
}

const nextButton = () => screen.getByRole("button", { name: "Volgende vraag" })

describe("StepSituation: andere starttijd", () => {
  afterEach(cleanup)

  it("is a text input with a numeric keyboard, not a time picker", () => {
    render(<Harness onNextStep={vi.fn()} />)

    expect(input().getAttribute("type")).toBe("text")
    expect(input().getAttribute("inputmode")).toBe("numeric")
    expect(input().getAttribute("placeholder")).toBe("14:30")
  })

  it("adds the colon while typing", () => {
    render(<Harness onNextStep={vi.fn()} />)

    type("1430")

    expect(input().value).toBe("14:30")
  })

  it("goes to the next step with a valid time", async () => {
    const onNextStep = vi.fn()
    render(<Harness onNextStep={onNextStep} />)

    type("930")
    fireEvent.click(nextButton())

    await waitFor(() => expect(onNextStep).toHaveBeenCalledTimes(1))
    expect(input().value).toBe("9:30")
  })

  it("doesn't show an error while typing", () => {
    render(<Harness onNextStep={vi.fn()} />)

    type("2")

    expect(screen.queryByText(/Vul een tijd in als UU:MM/)).toBeNull()
  })

  it("shows an error for an invalid time on blur, and clears it once valid", async () => {
    render(<Harness onNextStep={vi.fn()} />)

    type("2560")
    fireEvent.blur(input())

    expect(
      await screen.findByText("Vul een tijd in als UU:MM, bijvoorbeeld 14:30"),
    ).toBeTruthy()
    expect(input().getAttribute("aria-invalid")).toBe("true")

    fireEvent.change(input(), { target: { value: "" } })
    type("1430")

    await waitFor(() =>
      expect(screen.queryByText(/Vul een tijd in als UU:MM/)).toBeNull(),
    )
  })

  it("doesn't go to the next step with an invalid time", async () => {
    const onNextStep = vi.fn()
    render(<Harness onNextStep={onNextStep} />)

    type("2400")
    fireEvent.click(nextButton())

    expect(
      await screen.findByText("Vul een tijd in als UU:MM, bijvoorbeeld 14:30"),
    ).toBeTruthy()
    expect(onNextStep).not.toHaveBeenCalled()
  })
})
