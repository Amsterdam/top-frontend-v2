import { ActionGroup, Button } from "@amsterdam/design-system-react"
import { ChevronForwardIcon } from "@amsterdam/design-system-react-icons"
import dayjs from "dayjs"
import { RadioControl } from "@amsterdam/ee-ads-rhf"
import type { FormValuesVisit } from "../FormValuesVisit"
import { useFormContext, useWatch } from "react-hook-form"
import { StartTimeOtherField } from "./StartTimeOtherField"

type Props = {
  onNextStep: () => void
}

function StepSituation({ onNextStep }: Props) {
  const { control, trigger } = useFormContext<FormValuesVisit>()
  const startTimeValue = useWatch({
    control,
    name: "start_time",
  })

  const otherStartTimeValue = useWatch({
    control,
    name: "start_time_other",
  })

  const situation = useWatch({
    control,
    name: "situation",
  })

  const disabled =
    !situation ||
    !startTimeValue ||
    (startTimeValue === "other" && !otherStartTimeValue)

  const now = dayjs().format("HH:mm")

  // The other start time is only validated on blur, so check it here too: a time like "25:00"
  // mustn't get through.
  const goToNextStep = async () => {
    if (startTimeValue !== "other" || (await trigger("start_time_other"))) {
      onNextStep()
    }
  }

  return (
    <>
      <RadioControl<FormValuesVisit>
        label="Starttijd onderzoek"
        name="start_time"
        options={[
          { label: `Nu (${now})`, value: now },
          { label: "Anders...", value: "other" },
        ]}
        registerOptions={{
          required: "Starttijd is verplicht",
        }}
        wrapperProps={{
          className: "ams-mb-l",
        }}
      />

      {startTimeValue === "other" && <StartTimeOtherField />}

      <RadioControl<FormValuesVisit>
        label="Welke situatie is van toepassing?"
        name="situation"
        options={[
          { label: "Niemand aanwezig", value: "nobody_present" },
          { label: "Geen medewerking", value: "no_cooperation" },
          { label: "Toegang verleend", value: "access_granted" },
          { label: "Neemt contact op", value: "awaiting_response" },
        ]}
        registerOptions={{
          required: "Situatie is verplicht",
        }}
        wrapperProps={{
          className: "ams-mb-l",
        }}
      />
      <ActionGroup>
        <Button
          onClick={goToNextStep}
          icon={ChevronForwardIcon}
          disabled={disabled}
        >
          Volgende vraag
        </Button>
      </ActionGroup>
    </>
  )
}

export default StepSituation
