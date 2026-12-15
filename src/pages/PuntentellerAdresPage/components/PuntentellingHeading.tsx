import { useState } from "react"
import {
  Badge,
  Button,
  Column,
  Heading,
  Paragraph,
  Row,
} from "@amsterdam/design-system-react"
import {
  CheckMarkIcon,
  DownloadIcon,
} from "@amsterdam/design-system-react-icons"
import { useToast } from "@/components/toasts/useToast"
import { useHasUnsavedChanges } from "../helpers/useHasUnsavedChanges"
import { downloadPuntentellingPdf } from "../StepResultaat/pdf/downloadPuntentellingPdf"
import styles from "./PuntentellingHeading.module.css"

type Props = {
  /** The full adres, with postcode and woonplaats when known. */
  adres: string
  /** Whether the saved puntentelling is definitief; none for a new, unsaved one. */
  completed?: boolean
  /** The payload of the last save; see useHasUnsavedChanges. */
  savedPayload?: string
  /** The resultaat of the last save. */
  resultaat?: PuntentellerResultaat
  onMaakDefinitief: () => void
  isMaakDefinitiefPending: boolean
  /** False while unsaved input kept on the device waits to be restored or discarded: until
   * then it's unclear which version would become definitief or end up in the pdf. */
  showActions?: boolean
}

/**
 * The page heading with the puntentelling's status: a Concept badge while it's a saved concept,
 * like in the overview, "Download als pdf" and "Maak definitief". Both are only offered while the
 * form is as it was saved, so the pdf and what becomes definitief are the resultaat that goes with
 * it. Saving again makes it a concept again, so there's no way back needed.
 */
export function PuntentellingHeading({
  adres,
  completed,
  savedPayload,
  resultaat,
  onMaakDefinitief,
  isMaakDefinitiefPending,
  showActions = true,
}: Props) {
  const hasUnsavedChanges = useHasUnsavedChanges(savedPayload)
  const { showToast } = useToast()
  const [isDownloading, setIsDownloading] = useState(false)
  const isConcept = completed === false
  const canAct = showActions && !hasUnsavedChanges
  const showDownload = canAct && savedPayload !== undefined && !!resultaat
  const showMaakDefinitief = canAct && isConcept

  const onDownload = async () => {
    if (!resultaat || savedPayload === undefined) return
    setIsDownloading(true)
    try {
      const { huidige_huurprijs } = JSON.parse(savedPayload) as {
        huidige_huurprijs?: unknown
      }
      await downloadPuntentellingPdf({
        resultaat,
        huidigeHuurprijs: huidige_huurprijs,
        adres,
        completed,
      })
    } catch (error) {
      console.error("The pdf couldn't be made:", error)
      showToast({
        title: "Pdf niet gemaakt",
        description:
          "Er ging iets mis bij het maken van de pdf. Probeer het opnieuw.",
        severity: "error",
      })
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Row
      align="between"
      alignVertical="center"
      wrap
      className={savedPayload !== undefined ? styles.saved : undefined}
    >
      <Column gap="none">
        <Row gap="small" alignVertical="center" wrap>
          <Heading level={1}>Puntentelling</Heading>
          {isConcept && <Badge label="Concept" color="orange" />}
        </Row>
        {adres && <Paragraph size="large">{adres}</Paragraph>}
      </Column>
      {(showDownload || showMaakDefinitief) && (
        <Row gap="small" wrap>
          {showDownload && (
            <Button
              type="button"
              variant="secondary"
              icon={DownloadIcon}
              iconBefore
              onClick={onDownload}
              disabled={isDownloading}
            >
              Download als pdf
            </Button>
          )}
          {showMaakDefinitief && (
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
      )}
    </Row>
  )
}
