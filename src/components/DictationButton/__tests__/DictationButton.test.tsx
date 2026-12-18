import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { FormProvider, useForm } from "react-hook-form"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DictationButton } from "../DictationButton"

type FormValues = { notes: string }

// Minimal stand-in for the browser's SpeechRecognition.
class FakeRecognition {
  static instance: FakeRecognition | undefined
  lang = ""
  continuous = false
  interimResults = false
  onresult: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  onend: (() => void) | null = null
  constructor() {
    FakeRecognition.instance = this
  }
  start() {}
  stop() {
    this.onend?.()
  }
  abort() {
    this.onend?.()
  }
  say(transcript: string) {
    this.onresult?.({
      resultIndex: 0,
      results: [Object.assign([{ transcript }], { isFinal: true })],
    })
  }
}

const Harness = ({ initial = "" }: { initial?: string }) => {
  const form = useForm<FormValues>({ defaultValues: { notes: initial } })
  return (
    <FormProvider {...form}>
      <textarea aria-label="Notitie" {...form.register("notes")} />
      <DictationButton<FormValues> name="notes" />
    </FormProvider>
  )
}

const textarea = () => screen.getByLabelText<HTMLTextAreaElement>("Notitie")

const dictate = (transcript: string) => {
  fireEvent.click(screen.getByRole("button", { name: "Dicteer" }))
  act(() => FakeRecognition.instance?.say(transcript))
  fireEvent.click(screen.getByRole("button", { name: "Pauzeer dicteren" }))
}

beforeEach(() => {
  vi.stubGlobal("SpeechRecognition", FakeRecognition)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  FakeRecognition.instance = undefined
})

describe("DictationButton", () => {
  it("appends dictated text to the field", () => {
    render(<Harness initial="Niet thuis." />)
    dictate("buurman gesproken")
    expect(textarea().value).toBe("Niet thuis. Buurman gesproken")
  })

  it("undoes only the last dictation", () => {
    render(<Harness initial="Niet thuis." />)
    dictate("buurman gesproken")
    fireEvent.click(
      screen.getByRole("button", { name: "Laatste dictaat ongedaan maken" }),
    )
    expect(textarea().value).toBe("Niet thuis.")
  })

  it("hides undo once the user edits the text", () => {
    render(<Harness />)
    dictate("bewoner niet thuis")
    fireEvent.change(textarea(), { target: { value: "Eigen tekst" } })
    expect(
      screen.queryByRole("button", { name: "Laatste dictaat ongedaan maken" }),
    ).toBeNull()
  })

  it("clears the field without confirmation", () => {
    render(<Harness initial="Zelf getypt" />)
    fireEvent.click(screen.getByRole("button", { name: "Tekst leegmaken" }))
    expect(textarea().value).toBe("")
  })

  it("shows no undo or clear for an empty field", () => {
    render(<Harness />)
    expect(screen.queryByRole("button", { name: "Tekst leegmaken" })).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Laatste dictaat ongedaan maken" }),
    ).toBeNull()
  })
})
