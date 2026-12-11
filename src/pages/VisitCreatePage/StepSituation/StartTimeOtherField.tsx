import {
  ErrorMessage,
  Field,
  Label,
  Paragraph,
  TextInput,
} from "@amsterdam/design-system-react"
import { Controller, useFormContext } from "react-hook-form"
import type { FormValuesVisit } from "../FormValuesVisit"
import { formatTimeInput, parseTime } from "../helpers/time"

const NAME = "start_time_other"
const DESCRIPTION_ID = `${NAME}-description`
const ERROR_ID = `${NAME}-error`

const RULES = {
  required: "Starttijd is verplicht",
  validate: (value: string) =>
    parseTime(value) !== null ||
    "Vul een tijd in als UU:MM, bijvoorbeeld 14:30",
}

/**
 * The start time for "Anders...", typed as UU:MM. A text input rather than
 * `<input type="time">`: the device's time picker can't be used on some phones (its buttons
 * fall off-screen with a larger font size or zoom), and the app can't change it.
 *
 * The form validates on every change, which would show an error after the first digit. So the
 * value is set without validating, and validated on blur and by "Volgende vraag" instead; once
 * there's an error, every change revalidates, so it clears as soon as the time is valid.
 */
export function StartTimeOtherField() {
  const { control, setValue, trigger } = useFormContext<FormValuesVisit>()

  return (
    <Controller<FormValuesVisit, typeof NAME>
      name={NAME}
      control={control}
      rules={RULES}
      render={({ field, fieldState }) => {
        const error = fieldState.error?.message
        return (
          <Field invalid={Boolean(error)} className="ams-mb-l">
            <Label htmlFor={NAME}>Andere starttijd</Label>
            <Paragraph id={DESCRIPTION_ID} size="small">
              Vul de tijd in als UU:MM, bijvoorbeeld 14:30.
            </Paragraph>
            {error && <ErrorMessage id={ERROR_ID}>{error}</ErrorMessage>}
            <TextInput
              id={NAME}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={(event) =>
                setValue(
                  NAME,
                  formatTimeInput(event.target.value, field.value),
                  { shouldDirty: true, shouldValidate: Boolean(error) },
                )
              }
              onBlur={() => {
                field.onBlur()
                if (field.value) void trigger(NAME)
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="14:30"
              maxLength={5}
              size={5}
              invalid={Boolean(error)}
              aria-describedby={
                error ? `${DESCRIPTION_ID} ${ERROR_ID}` : DESCRIPTION_ID
              }
            />
          </Field>
        )
      }}
    />
  )
}
