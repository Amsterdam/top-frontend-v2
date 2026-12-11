import {
  Alert,
  Link,
  Paragraph,
  UnorderedList,
} from "@amsterdam/design-system-react"
import { useNavigate } from "react-router"
import { formatDate } from "@/shared/dateFormatters"
import type { listStoredChanges } from "@/shared/storedChanges"

type Props = {
  bagId: string
  storedChanges: ReturnType<typeof listStoredChanges>
  /** Passed on to a new puntentelling, like the Nieuwe puntentelling button does. */
  search: string
}

/**
 * The address's puntentellingen with input kept on this device that wasn't saved (see
 * storedChanges), e.g. after saving failed without signal, so they're easy to find again.
 */
export function StoredChangesListAlert({
  bagId,
  storedChanges,
  search,
}: Props) {
  const navigate = useNavigate()

  return (
    <Alert
      heading="Niet-opgeslagen wijzigingen op dit apparaat"
      headingLevel={2}
      severity="warning"
    >
      <Paragraph className="ams-mb-s">
        {storedChanges.length === 1
          ? "Deze puntentelling heeft wijzigingen die nog niet zijn opgeslagen. Open de puntentelling om de wijzigingen te herstellen en op te slaan."
          : "Deze puntentellingen hebben wijzigingen die nog niet zijn opgeslagen. Open een puntentelling om de wijzigingen te herstellen en op te slaan."}
      </Paragraph>
      <UnorderedList>
        {storedChanges.map(({ puntentellingId, savedAt }) => {
          const href =
            puntentellingId === undefined
              ? `/puntenteller/${bagId}/nieuw${search}`
              : `/puntenteller/${bagId}/${puntentellingId}`
          return (
            <UnorderedList.Item key={puntentellingId ?? "nieuw"}>
              <Link
                href={href}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(href)
                }}
              >
                {puntentellingId === undefined
                  ? "Nieuwe puntentelling"
                  : "Bestaande puntentelling"}
              </Link>
              , laatst gewijzigd op{" "}
              {formatDate(savedAt, "D MMM YYYY [om] HH:mm")}
            </UnorderedList.Item>
          )
        })}
      </UnorderedList>
    </Alert>
  )
}
