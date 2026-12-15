import type { FocusEvent } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import {
  TextInputControl,
  type TextInputControlProps,
} from "@amsterdam/ee-ads-rhf"
import { toInputValue, withDecimalComma } from "../helpers/decimal"

type Props = Omit<
  TextInputControlProps<GebruikersinvoerFormValues>,
  "value" | "type" | "inputMode" | "onBlur"
>

/**
 * A text field for a decimal number, with a comma or a dot. Not a number input: the browser
 * then decides which separator is valid, and Chrome on Android refuses the comma. So the
 * field's registerOptions have to validate the value (see helpers/decimal).
 * A typed-in dot becomes a comma on leaving the field, so all fields look the same; not while
 * typing, as that would move the cursor.
 */
export function DecimalInputControl(props: Props) {
  const { control, setValue } = useFormContext<GebruikersinvoerFormValues>()
  const value = useWatch({ control, name: props.name })

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    const typed = event.target.value
    const shown = withDecimalComma(typed)
    if (shown !== typed) setValue(props.name, shown, { shouldTouch: true })
  }

  return (
    <TextInputControl<GebruikersinvoerFormValues>
      {...props}
      inputMode="decimal"
      value={toInputValue(value)}
      onBlur={handleBlur}
    />
  )
}
