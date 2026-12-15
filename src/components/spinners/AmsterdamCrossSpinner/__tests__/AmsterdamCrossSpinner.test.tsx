import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { AmsterdamCrossSpinner } from "../AmsterdamCrossSpinner"
import styles from "../AmsterdamCrossSpinner.module.css"

afterEach(cleanup)

it("announces that the page is loading, placed for a full page", () => {
  render(<AmsterdamCrossSpinner />)

  const status = screen.getByRole("status")
  expect(status.textContent).toBe("Bezig met laden")
  expect(status.className).toBe(styles.fullPageContainer)
})
