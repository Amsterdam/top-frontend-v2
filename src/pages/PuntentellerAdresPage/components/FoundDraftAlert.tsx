import { Alert, Button, Paragraph, Row } from "@amsterdam/design-system-react"
import { DeleteIcon, HistoryIcon } from "@amsterdam/design-system-react-icons"
import { formatDate } from "@/shared/dateFormatters"
import type { PuntentellingDraft } from "@/shared/puntentellingDraft"

type Props = {
  draft: PuntentellingDraft
  /** Whether the draft is of a saved puntentelling, rather than a new one. */
  isSaved: boolean
  onRestore: () => void
  onDiscard: () => void
}

/**
 * Shown instead of the steps when there's input kept on the device that wasn't saved, e.g.
 * because saving failed without signal. The user picks it up again or throws it away before
 * the form opens.
 */
export function FoundDraftAlert({
  draft,
  isSaved,
  onRestore,
  onDiscard,
}: Props) {
  return (
    <Alert
      heading="Niet-opgeslagen invoer gevonden"
      headingLevel={2}
      severity="warning"
    >
      <Paragraph>
        Op deze telefoon staat invoer voor deze puntentelling die nog niet is
        opgeslagen (laatst gewijzigd op{" "}
        {formatDate(draft.savedAt, "D MMM YYYY [om] HH:mm")}).
      </Paragraph>
      <Paragraph className="ams-mb-m">
        {isSaved
          ? "Kies Weggooien om verder te gaan met de laatst opgeslagen versie."
          : "Kies Weggooien om opnieuw te beginnen."}
      </Paragraph>
      {/* A Row rather than an ActionGroup, whose buttons grow to fill the alert's width. */}
      <Row wrap>
        <Button icon={HistoryIcon} iconBefore onClick={onRestore}>
          Herstellen
        </Button>
        <Button
          variant="secondary"
          icon={DeleteIcon}
          iconBefore
          onClick={onDiscard}
        >
          Weggooien
        </Button>
      </Row>
    </Alert>
  )
}
