import { useEffect } from "react"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { FormProvider } from "@amsterdam/ee-ads-rhf"
import { useForm, type UseFormReturn } from "react-hook-form"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StepWoninggegevens } from "../StepWoninggegevens/StepWoninggegevens"

type Form = UseFormReturn<GebruikersinvoerFormValues>

function Harness({
  values,
  invoerwaarden,
  onForm,
  onNextStep = vi.fn(),
}: {
  values: Partial<GebruikersinvoerFormValues>
  invoerwaarden?: PuntentellerInvoerwaarden
  /** Hands the form to the test, e.g. to trigger validation. */
  onForm?: (form: Form) => void
  onNextStep?: () => void
}) {
  const form = useForm<GebruikersinvoerFormValues>({ defaultValues: values })
  useEffect(() => {
    onForm?.(form)
  }, [form, onForm])
  return (
    <FormProvider form={form} onSubmit={vi.fn()}>
      <StepWoninggegevens
        invoerwaarden={invoerwaarden}
        onNextStep={onNextStep}
      />
    </FormProvider>
  )
}

const energielabelSelect = () =>
  screen.queryByRole<HTMLSelectElement>("combobox", { name: "Energielabel" })
const energieIndexInput = () =>
  screen.queryByLabelText<HTMLInputElement>("Energie-index", {
    selector: "input:not([type=radio])",
  })
const bouwjaarInput = () =>
  screen.queryByLabelText<HTMLInputElement>("Bouwjaar", {
    selector: "input:not([type=radio])",
  })

describe("StepWoninggegevens", () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("asks for a choice when there's no energielabel, instead of showing the first label", () => {
    render(
      <Harness values={{ energie_type: "label", energielabel_klasse: "" }} />,
    )

    const select = energielabelSelect()!
    expect(select.value).toBe("")
    expect(select.selectedOptions[0].textContent).toBe("Maak een keuze")
  })

  it.each([undefined, null, []])(
    "offers the current and previous two years when WOZ values are %j",
    (wozWaarden) => {
      vi.useFakeTimers({ toFake: ["Date"] })
      vi.setSystemTime(new Date(2027, 0, 1))
      render(
        <Harness
          values={{ woz_peildatum_jaar: 2027, woz_waarde: 374000 }}
          invoerwaarden={
            wozWaarden === undefined
              ? undefined
              : {
                  straat: null,
                  huisnummer: null,
                  gebruiksoppervlakte: null,
                  woz_waarden: wozWaarden,
                  wozobjectnummer: null,
                  energie: null,
                  monument: false,
                  monument_soort: null,
                }
          }
        />,
      )

      const select = screen.getByRole<HTMLSelectElement>("combobox", {
        name: "WOZ-peildatum",
      })
      expect(
        Array.from(select.options, ({ label, value }) => ({ label, value })),
      ).toEqual([
        { label: "2027", value: "2027" },
        { label: "2026", value: "2026" },
        { label: "2025", value: "2025" },
      ])
      expect(select.value).toBe("2027")

      fireEvent.change(select, { target: { value: "2026" } })

      expect(select.value).toBe("2026")
      expect(
        screen.getByRole("textbox", { name: /WOZ-waarde/ }),
      ).toHaveProperty("value", "374000")
    },
  )

  it("shows only the field of the chosen energie_type", () => {
    const values = {
      energielabel_klasse: "C",
      energie_index: 1.45,
      bouwjaar: 1977,
    }

    render(<Harness values={{ ...values, energie_type: "label" }} />)
    expect(energielabelSelect()!.selectedOptions[0].textContent).toBe("Label C")
    expect(energieIndexInput()).toBeNull()
    expect(bouwjaarInput()).toBeNull()
    cleanup()

    render(<Harness values={{ ...values, energie_type: "index" }} />)
    expect(energieIndexInput()!.value).toBe("1,45")
    expect(energielabelSelect()).toBeNull()
    cleanup()

    render(<Harness values={{ ...values, energie_type: "bouwjaar" }} />)
    expect(bouwjaarInput()!.value).toBe("1977")
    expect(energielabelSelect()).toBeNull()
  })

  it("opens a keypad with a decimal separator only for the decimal fields", () => {
    render(<Harness values={{ energie_type: "index" }} />)

    const inputMode = (name: RegExp) =>
      screen.getByRole<HTMLInputElement>("textbox", { name }).inputMode
    expect(inputMode(/Energie-index/)).toBe("decimal")
    expect(inputMode(/Huidige huurprijs/)).toBe("decimal")
    expect(inputMode(/WOZ-waarde/)).toBe("numeric")
  })

  it("switches the field when another energie_type is chosen", () => {
    render(
      <Harness values={{ energie_type: "bouwjaar", energie_index: 1.45 }} />,
    )

    fireEvent.click(screen.getByRole("radio", { name: "Energie-index" }))

    expect(energieIndexInput()!.value).toBe("1,45")
    expect(bouwjaarInput()).toBeNull()
  })

  it("doesn't require the fields of the energie_types that aren't chosen (anymore)", async () => {
    let form: Form | undefined
    render(
      <Harness
        onForm={(f) => {
          form = f
        }}
        values={{
          energie_type: "label",
          bouwjaar: 1977,
          energielabel_klasse: "",
          energie_index: null,
        }}
      />,
    )

    fireEvent.click(screen.getByRole("radio", { name: "Bouwjaar" }))
    // Other required fields (WOZ-waarde, type woning, ...) are empty here, so only look at
    // the energielabel.
    await act(() => form!.trigger())

    expect(form!.getFieldState("energielabel_klasse").error).toBeUndefined()
  })

  describe("Volgende stap", () => {
    const complete: Partial<GebruikersinvoerFormValues> = {
      woz_peildatum_jaar: 2025,
      woz_waarde: 374000,
      energie_type: "bouwjaar",
      bouwjaar: 1977,
      type_woning: "Eengezinswoning",
    }
    const volgendeStap = () =>
      fireEvent.click(screen.getByRole("button", { name: "Volgende stap" }))

    it.each(["", "0", "725.50", "725,50"])(
      "accepts optional current rent '%s'",
      async (huurprijs) => {
        const onNextStep = vi.fn()
        render(<Harness values={complete} onNextStep={onNextStep} />)
        const input = screen.getByRole("textbox", {
          name: /Huidige huurprijs/,
        })
        expect(input.hasAttribute("required")).toBe(false)
        fireEvent.change(input, { target: { value: huurprijs } })

        volgendeStap()

        await waitFor(() => expect(onNextStep).toHaveBeenCalledTimes(1))
      },
    )

    it("rejects a negative current rent and lists the error", async () => {
      const onNextStep = vi.fn()
      render(<Harness values={complete} onNextStep={onNextStep} />)
      fireEvent.change(
        screen.getByRole("textbox", { name: /Huidige huurprijs/ }),
        { target: { value: "-1" } },
      )

      volgendeStap()

      expect(
        await screen.findByRole("link", {
          name: "Vul een geldige huurprijs van 0 euro of meer in.",
        }),
      ).toBeDefined()
      expect(onNextStep).not.toHaveBeenCalled()
    })

    it.each([
      [
        "Huidige huurprijs",
        "1.250",
        "Vul het bedrag in zonder punt of komma voor duizendtallen, bijvoorbeeld 1250.",
      ],
      [
        "WOZ-waarde",
        "350.000",
        "WOZ-waarde: vul alleen cijfers in, zonder punt of komma.",
      ],
      [
        "Bouwjaar",
        "19,77",
        "Bouwjaar: vul alleen cijfers in, zonder punt of komma.",
      ],
    ])("rejects %s '%s'", async (label, value, message) => {
      const onNextStep = vi.fn()
      render(<Harness values={complete} onNextStep={onNextStep} />)
      fireEvent.change(
        screen.getByRole("textbox", { name: new RegExp(label) }),
        { target: { value } },
      )

      volgendeStap()

      expect(await screen.findByRole("link", { name: message })).toBeDefined()
      expect(onNextStep).not.toHaveBeenCalled()
    })

    it("goes to the next step when the required fields are filled in", async () => {
      const onNextStep = vi.fn()
      render(<Harness values={complete} onNextStep={onNextStep} />)

      volgendeStap()

      await waitFor(() => expect(onNextStep).toHaveBeenCalledTimes(1))
    })

    it("stays on the step and shows the errors in an InvalidFormAlert, which gets focus", async () => {
      const onNextStep = vi.fn()
      render(
        <Harness
          values={{ ...complete, bouwjaar: null, type_woning: null }}
          onNextStep={onNextStep}
        />,
      )

      volgendeStap()

      const alert = (
        await screen.findByRole("heading", {
          name: "Verbeter de fouten voor u verder gaat",
        })
      ).closest(".ams-invalid-form-alert") as HTMLElement
      // In page order, linking to the fields.
      expect(
        within(alert)
          .getAllByRole("link")
          .map((link) => [link.textContent, link.getAttribute("href")]),
      ).toEqual([
        ["Bouwjaar is verplicht", "#bouwjaar"],
        ["Type woning is verplicht", "#type_woning-0"],
      ])
      await waitFor(() => expect(document.activeElement).toBe(alert))
      expect(onNextStep).not.toHaveBeenCalled()
    })
  })
})
