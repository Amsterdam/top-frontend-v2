import { Paragraph } from "@amsterdam/design-system-react"
import { Card, CardListSkeleton, CaseEventTimeline } from "@/components"
import { useCaseEvents } from "@/api/hooks"
import { HistoryIcon } from "@amsterdam/design-system-react-icons"

type Props = {
  caseId?: number
  loading?: boolean
}

export default function HistoryCard({ caseId, loading = false }: Props) {
  const { data: events, isPending, isError } = useCaseEvents(caseId)
  const isLoading = loading || isPending

  if (!caseId && !loading) return null

  return (
    <Card
      title="Zaakhistorie"
      icon={HistoryIcon}
      loading={isLoading}
      loadingLabel="Zaakhistorie"
      loadingBody={<CardListSkeleton items={4} linesPerItem={2} />}
      error={isError ? "Zaakhistorie kon niet worden opgehaald." : undefined}
    >
      {events?.length === 0 ? (
        <Paragraph>Er is nog geen zaakhistorie.</Paragraph>
      ) : (
        <CaseEventTimeline data={events} />
      )}
    </Card>
  )
}
