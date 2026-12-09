import { type ReactNode } from "react"
import {
  ActionGroup,
  Button,
  Column,
  Grid,
  Heading,
  Row,
  Skeleton,
  StandaloneLink,
} from "@amsterdam/design-system-react"
import {
  AwardRibbonIcon,
  ChevronBackwardIcon,
  DeleteIcon,
  HouseIcon,
  PencilIcon,
} from "@amsterdam/design-system-react-icons"
import dayjs from "dayjs"
import { useLocation, useNavigate, useParams } from "react-router"

import {
  useCase,
  useItinerary,
  useMeldingen,
  useRegistrations,
} from "@/api/hooks"
import { StatusBadge } from "@/components"
import { isAcceptanceOrLocalEnvironment } from "@/config/isAcceptanceOrLocalEnvironment"
import {
  AddToItineraryAlert,
  AddToItineraryButton,
  formatAddress,
  getWorkflowName,
  useAddToItinerary,
} from "@/shared"

import CaseInfoCard from "./CaseInfoCard/CaseInfoCard"
import HistoryCard from "./HistoryCard/HistoryCard"
import BAGCard from "./BAGCard/BAGCard"
import BRPCard from "./BRPCard/BRPCard"
import LogbookCard from "./LogbookCard/LogbookCard"
import MeldingenCard from "./MeldingenCard/MeldingenCard"
import VakantieverhuurCard from "./VakantieverhuurCard/VakantieverhuurCard"
import PermitsCard from "./PermitsCard/PermitsCard"
import PermitsCardDecos from "./PermitsCardDecos/PermitsCardDecos"
import {
  getMostRecentVisit,
  getVisitState,
  VisitState,
} from "@/components/ItineraryListItem/visit"
import CompleteVisitButton from "@/pages/ListPage/components/CompleteVisitButton/CompleteVisitButton"
import { useDeleteItineraryItem } from "@/pages/ListPage/hooks/useDeleteItineraryItem"

// The puntenteller only applies to this theme (compared by name, like elsewhere).
const PUNTENTELLER_THEME_NAME = "goed verhuurderschap"

export default function CaseDetailPage() {
  const { itineraryId, caseId } = useParams<{
    itineraryId?: string
    caseId: string
  }>()
  const { data, isPending } = useCase(Number(caseId))
  const { data: itinerary, isLoading: isItineraryLoading } =
    useItinerary(itineraryId)
  const statusName = getWorkflowName(data?.workflows)
  const navigate = useNavigate()
  const location = useLocation()

  const backTo = itineraryId
    ? `/looplijsten/${itineraryId}`
    : ((location.state as { back?: string } | null)?.back ?? "/zoeken")

  const itineraryItem = itinerary?.items.find(
    (item) => item?.case.id === Number(caseId),
  )
  const { deleteItineraryItem, dialog } = useDeleteItineraryItem(
    itineraryItem,
    {
      itineraryId,
      onSuccess: () => {
        if (itineraryId) {
          navigate(`/looplijsten/${itineraryId}`)
        }
      },
    },
  )
  const visitState = itineraryItem ? getVisitState(itineraryItem) : undefined
  const mostRecentVisit = itineraryItem
    ? getMostRecentVisit(itineraryItem)
    : null

  const bagId = data?.address?.bag_id
  // The puntenteller routes only exist outside PROD (see routes.tsx).
  const showPuntenteller =
    isAcceptanceOrLocalEnvironment() &&
    Boolean(bagId) &&
    data?.theme?.name?.trim().toLowerCase() === PUNTENTELLER_THEME_NAME
  const startDate = dayjs().subtract(1, "year").startOf("year").format()
  const {
    data: registrationsData,
    isPending: isBusyRegistrations,
    isError: isErrorRegistrations,
  } = useRegistrations(bagId)
  const {
    data: meldingenData,
    isPending: isBusyMeldingen,
    isError: isErrorMeldingen,
  } = useMeldingen(bagId, startDate)

  const registrations = registrationsData || []
  const meldingen = (meldingenData?.data || []) as Melding[]
  const isBusyVakantieverhuur = isBusyRegistrations || isBusyMeldingen
  const showDummyVakantieverhuurData =
    Boolean(bagId) &&
    isAcceptanceOrLocalEnvironment() &&
    !isBusyVakantieverhuur &&
    !registrations.length &&
    !meldingen.length
  const addToItinerary = useAddToItinerary(data)

  const backLink = (
    <StandaloneLink
      href="#"
      icon={ChevronBackwardIcon}
      onClick={() => navigate(backTo)}
    >
      {itineraryId ? "Terug naar looplijst" : "Terug naar zoeken"}
    </StandaloneLink>
  )

  if (isPending) {
    return (
      <>
        {dialog}
        <Grid paddingVertical="large" gapVertical="large">
          <Grid.Cell span="all" appearance="transparent">
            <Column gap="small">
              {backLink}
              <Row align="between" wrap>
                <Row wrap alignVertical="center">
                  <Skeleton>
                    <Skeleton.Heading lines={1} />
                  </Skeleton>
                </Row>
              </Row>
            </Column>
          </Grid.Cell>

          <Grid.Subgrid span={{ narrow: 4, medium: 8, wide: 8 }}>
            <Grid.Cell span="all">
              <CaseInfoCard loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <BAGCard data={undefined} loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <BRPCard loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <PermitsCard loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <PermitsCardDecos loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <VakantieverhuurCard loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <MeldingenCard startDate={startDate} loading />
            </Grid.Cell>
          </Grid.Subgrid>

          <Grid.Subgrid span={{ narrow: 4, medium: 8, wide: 4 }}>
            <Grid.Cell span="all">
              <LogbookCard loading />
            </Grid.Cell>
            <Grid.Cell span="all">
              <HistoryCard loading />
            </Grid.Cell>
          </Grid.Subgrid>
        </Grid>
      </>
    )
  }

  if (!data) {
    return null
  }

  const renderHeader = (addToItineraryButton?: ReactNode) => (
    <Row align="between" alignVertical="center" wrap>
      <Row wrap alignVertical="center">
        <Heading level={1}>{formatAddress(data.address, true)}</Heading>
        <StatusBadge statusName={statusName} />
      </Row>
      <ActionGroup>
        {showPuntenteller && (
          <Button
            variant="secondary"
            icon={AwardRibbonIcon}
            onClick={() => navigate(`/puntenteller/${bagId}/nieuw`)}
          >
            Puntenteller
          </Button>
        )}
        {visitState === VisitState.InProgress &&
          itineraryItem &&
          mostRecentVisit && (
            <>
              <Button
                variant="secondary"
                icon={PencilIcon}
                onClick={() =>
                  navigate(
                    `/looplijsten/${itineraryId}/zaken/${itineraryItem.case?.id}/bezoek/${mostRecentVisit.id}`,
                  )
                }
              >
                Bewerken
              </Button>
              <CompleteVisitButton
                visitId={mostRecentVisit.id}
                itineraryItemId={itineraryItem.id}
              />
            </>
          )}
        {visitState === VisitState.Pending && itineraryItem && (
          <>
            <Button
              variant="secondary"
              icon={DeleteIcon}
              onClick={deleteItineraryItem}
            >
              Verwijderen
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                navigate(
                  `/looplijsten/${itineraryId}/zaken/${caseId}/bezoek/nieuw`,
                )
              }
              icon={HouseIcon}
            >
              Bezoek
            </Button>
          </>
        )}
        {addToItineraryButton}
      </ActionGroup>
    </Row>
  )

  return (
    <>
      {dialog}
      <Grid paddingVertical="large" gapVertical="large">
        <Grid.Cell span="all" appearance="transparent">
          <Column gap="large">
            {backLink}
            {itineraryItem || isItineraryLoading ? (
              renderHeader()
            ) : (
              <>
                {renderHeader(
                  <AddToItineraryButton
                    canAdd={addToItinerary.canAdd}
                    onAdd={addToItinerary.onAdd}
                    status={addToItinerary.status}
                  />,
                )}
                <AddToItineraryAlert addToItinerary={addToItinerary} />
              </>
            )}
          </Column>
        </Grid.Cell>

        <Grid.Subgrid span={{ narrow: 4, medium: 8, wide: 8 }}>
          <Grid.Cell span="all">
            <CaseInfoCard data={data} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <BAGCard data={data} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <BRPCard data={data} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <PermitsCard bagId={bagId} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <PermitsCardDecos bagId={bagId} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <VakantieverhuurCard
              registrations={registrations}
              showDummyData={showDummyVakantieverhuurData}
              loading={isBusyRegistrations}
              isError={isErrorRegistrations}
            />
          </Grid.Cell>
          <Grid.Cell span="all">
            <MeldingenCard
              meldingen={meldingen}
              startDate={startDate}
              showDummyData={showDummyVakantieverhuurData}
              loading={isBusyMeldingen}
              isError={isErrorMeldingen}
            />
          </Grid.Cell>
        </Grid.Subgrid>

        <Grid.Subgrid span={{ narrow: 4, medium: 8, wide: 4 }}>
          <Grid.Cell span="all">
            <LogbookCard caseId={data?.id} />
          </Grid.Cell>
          <Grid.Cell span="all">
            <HistoryCard caseId={data?.id} />
          </Grid.Cell>
        </Grid.Subgrid>
      </Grid>
    </>
  )
}
