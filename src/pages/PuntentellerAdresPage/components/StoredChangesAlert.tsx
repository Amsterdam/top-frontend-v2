import { Alert, Button, Paragraph, Row } from "@amsterdam/design-system-react"
import { DeleteIcon, HistoryIcon } from "@amsterdam/design-system-react-icons"
import { formatDate } from "@/shared/dateFormatters"
import type { StoredChanges } from "@/shared/storedChanges"

type Props = {
  storedChanges: StoredChanges
  /** Whether the changes are of a saved puntentelling, rather than a new one. */
  isSaved: boolean
  onRestore: () => void
  onDiscard: () => void
}

/**
 * Shown instead of the steps when there's input kept on the device that wasn't saved, e.g.
 * because saving failed without signal. The user picks it up again or throws it away before
 * the form opens.
 */
export function StoredChangesAlert({
  storedChanges,
  isSaved,
  onRestore,
  onDiscard,
}: Props) {
  return (
    <Alert
      heading="Niet-opgeslagen wijzigingen gevonden"
      headingLevel={2}
      severity="warning"
    >
      <Paragraph>
        Op deze telefoon staan wijzigingen voor deze puntentelling die nog niet
        zijn opgeslagen. De laatste wijziging was op{" "}
        {formatDate(storedChanges.savedAt, "D MMM YYYY [om] HH:mm")}.
      </Paragraph>
      <Paragraph className="ams-mb-m">
        {isSaved
          ? "Kies Herstellen om verder te gaan met deze wijzigingen. Kies Weggooien om terug te gaan naar de laatst opgeslagen versie."
          : "Kies Herstellen om verder te gaan met deze wijzigingen. Kies Weggooien om opnieuw te beginnen."}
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
