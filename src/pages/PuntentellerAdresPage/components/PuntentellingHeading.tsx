import { Badge, Button, Heading, Row } from "@amsterdam/design-system-react"
import { CheckMarkIcon } from "@amsterdam/design-system-react-icons"
import { useHasUnsavedChanges } from "../helpers/useHasUnsavedChanges"
import styles from "./PuntentellingHeading.module.css"

type Props = {
  adres: string
  /** Whether the saved puntentelling is definitief; none for a new, unsaved one. */
  completed?: boolean
  /** The payload of the last save; see useHasUnsavedChanges. */
  savedPayload?: string
  onMaakDefinitief: () => void
  isMaakDefinitiefPending: boolean
  /** False while unsaved input kept on the device waits to be restored or discarded: until
   * then it's unclear which version would become definitief. */
  showMaakDefinitief?: boolean
}

/**
 * The page heading with the puntentelling's status: a Concept badge while it's a saved concept,
 * like in the overview, and "Maak definitief". That's only offered while the form is as it was
 * saved, so what becomes definitief is the resultaat that goes with it. Saving again makes it a
 * concept again, so there's no way back needed.
 */
export function PuntentellingHeading({
  adres,
  completed,
  savedPayload,
  onMaakDefinitief,
  isMaakDefinitiefPending,
  showMaakDefinitief = true,
}: Props) {
  const hasUnsavedChanges = useHasUnsavedChanges(savedPayload)
  const isConcept = completed === false

  return (
    <Row
      align="between"
      alignVertical="center"
      wrap
      className={isConcept ? styles.concept : undefined}
    >
      <Row gap="small" alignVertical="center" wrap>
        <Heading level={1}>Puntentelling {adres && `(${adres})`}</Heading>
        {isConcept && <Badge label="Concept" color="orange" />}
      </Row>
      {isConcept && showMaakDefinitief && !hasUnsavedChanges && (
        <Button
          type="button"
          icon={CheckMarkIcon}
          iconBefore
          onClick={onMaakDefinitief}
          disabled={isMaakDefinitiefPending}
        >
          Maak definitief
        </Button>
      )}
    </Row>
  )
}
