import {
  Alert,
  Link,
  Paragraph,
  UnorderedList,
} from "@amsterdam/design-system-react"
import { useNavigate } from "react-router"
import { formatDate } from "@/shared/dateFormatters"
import type { listDrafts } from "@/shared/puntentellingDraft"

type Props = {
  bagId: string
  drafts: ReturnType<typeof listDrafts>
  /** Passed on to a new puntentelling, like the Nieuwe puntentelling button does. */
  search: string
}

/**
 * The address's puntentellingen with input kept on this device that wasn't saved (see
 * puntentellingDraft), e.g. after saving failed without signal, so they're easy to find again.
 */
export function DraftsAlert({ bagId, drafts, search }: Props) {
  const navigate = useNavigate()

  return (
    <Alert
      heading="Niet-opgeslagen invoer op deze telefoon"
      headingLevel={2}
      severity="warning"
    >
      <Paragraph className="ams-mb-s">
        Open de puntentelling om de invoer te herstellen en op te slaan.
      </Paragraph>
      <UnorderedList>
        {drafts.map(({ puntentellingId, savedAt }) => {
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
              </Link>{" "}
              (laatst gewijzigd op{" "}
              {formatDate(savedAt, "D MMM YYYY [om] HH:mm")})
            </UnorderedList.Item>
          )
        })}
      </UnorderedList>
    </Alert>
  )
}
