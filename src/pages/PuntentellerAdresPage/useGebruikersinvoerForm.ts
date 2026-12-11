import { useEffect, useMemo, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import {
  useAddressInvoerwaarden,
  useMaakPuntentellingDefinitief,
  useSavePuntentelling,
} from "@/api/hooks"
import { useToast } from "@/components/toasts/useToast"
import {
  storedChangesKey,
  readStoredChanges,
  removeStoredChanges,
  storeChanges,
  type StoredChanges,
} from "@/shared/storedChanges"
import { findMissingFields } from "./helpers/findMissingFields"
import { mapFormValuesToPayload } from "./helpers/mapFormValuesToPayload"
import { mapInvoerwaardenToFormValues } from "./helpers/mapInvoerwaardenToFormValues"
import { useInitialValues } from "./helpers/useInitialValues"
import { GEEN_MONUMENT } from "./fieldDefinitions"

const defaultValues: GebruikersinvoerFormValues = {
  binnenruimtes: [],
  buitenruimtes: [],

  bouwjaar: null,
  energie_type: "bouwjaar",
  energielabel_klasse: "",
  energie_index: null,
  gebruiksoppervlakte: 0,
  woz_waarde: 0,
  woz_peildatum_jaar: new Date().getFullYear(),
  type_woning: null,
  huidige_huurprijs: null,

  monument: false,
  monument_soort: GEEN_MONUMENT,
  zorgwoning: "false",
  woonvoorziening_handicap: "false",
  woonvoorziening_handicap_netto_investering: "",
  opgeleverd_2015_tot_en_met_2019: "false",
  in_gebruik_genomen_na_1_juli_2024: "false",
  kleiner_dan_40_m2_opgeleverd_2018_2022: "false",
  bijzondere_voorziening_intercom_met_beeld: "false",
}

const toPayloadJson = (values: GebruikersinvoerFormValues) =>
  JSON.stringify(mapFormValuesToPayload(values))

type Options = {
  /** Called once the backend has saved the invoer and returned the berekening. */
  onCalculated?: () => void
  /** Called instead of saving while required fields are missing (see findMissingFields). */
  onMissingFields?: () => void
}

export function useGebruikersinvoerForm(
  bagId?: string,
  { onCalculated, onMissingFields }: Options = {},
) {
  const {
    data: invoerwaarden,
    isPending: isInvoerwaardenPending,
    isError,
  } = useAddressInvoerwaarden(bagId)
  const initialValues = useInitialValues()
  const isPending = isInvoerwaardenPending || initialValues.isPending
  const savePuntentelling = useSavePuntentelling(bagId)
  const maakDefinitief = useMaakPuntentellingDefinitief(bagId)
  const navigate = useNavigate()
  const { showToast, dismissToast } = useToast()
  // The last successful save: its payload (as JSON) to tell whether the form has changed
  // since, and its resultaat, which stays when saving again fails.
  const [lastSave, setLastSave] = useState<{
    payload: string
    resultaat: PuntentellerResultaat
  }>()
  // The puntentelling the form saves to: the reopened one, or the one the first save made. Each
  // save after that changes it rather than adding another.
  const [savedId, setSavedId] = useState<number>()
  const puntentellingId = savedId ?? initialValues.puntentelling?.id
  // Whether the saved puntentelling is definitief, as the backend last returned it: saving
  // makes it a concept, "Maak definitief" definitief. None until there's a saved one.
  const [savedCompleted, setSavedCompleted] = useState<boolean>()
  const completed = savedCompleted ?? initialValues.puntentelling?.completed

  const form = useForm<GebruikersinvoerFormValues>({
    mode: "onChange",
    defaultValues,
  })

  // Fills the form once per address, as soon as everything it starts from has loaded. Each
  // layer wins over the one before: the defaults, the prefilled invoerwaarden (step 0), the
  // initial values (dummydata or a saved puntentelling). A saved puntentelling skips the
  // invoerwaarden: it starts from what was saved, not from what the address's data says now.
  // Only once, so a refetch of the invoerwaarden doesn't undo what the user has filled in
  // since, nor does the url changing to the puntentelling after its first save.
  const { puntentelling } = initialValues
  const startValues = useMemo(
    () => ({
      ...defaultValues,
      ...(invoerwaarden &&
        !puntentelling &&
        mapInvoerwaardenToFormValues(invoerwaarden)),
      ...initialValues.values,
    }),
    [invoerwaarden, puntentelling, initialValues.values],
  )
  // During render rather than in an effect, so the steps never render with the defaults:
  // StepWoninggegevens would take the reset's WOZ-peildatum for one the user picked, and
  // overwrite the (saved) WOZ-waarde with the invoerwaarden's.
  const [filledInForBagId, setFilledInForBagId] = useState<string>()
  const isFilledIn = filledInForBagId === bagId
  // The payload the form starts from: stored changes that are no different add nothing.
  const startPayload = useMemo(() => toPayloadJson(startValues), [startValues])
  // Input kept on the device from an earlier visit (see storedChanges), until the user
  // picks it up again or throws it away. The steps wait for that choice, so nothing is typed
  // over it and the steps' effects don't take its values for changes.
  const [storedChanges, setStoredChanges] = useState<StoredChanges>()
  const key =
    bagId === undefined ? undefined : storedChangesKey(bagId, puntentellingId)
  if (!isPending && !isFilledIn) {
    setFilledInForBagId(bagId)
    form.reset(startValues)

    const stored = key ? readStoredChanges(key) : null
    if (stored && toPayloadJson(stored.values) !== startPayload) {
      setStoredChanges(stored)
    } else if (key) {
      removeStoredChanges(key)
    }
  }

  // Keeps the input on the device while it differs from what was last saved (or, before the
  // first save, from where the form started), so a failed save or going back doesn't lose it.
  // Whether that worked, for the message when saving fails.
  const baselinePayload = lastSave?.payload ?? startPayload
  const areChangesStored = useRef(true)
  useEffect(() => {
    if (!key || !isFilledIn || storedChanges) return

    return form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (toPayloadJson(values) === baselinePayload) {
          removeStoredChanges(key)
          areChangesStored.current = true
        } else {
          areChangesStored.current = storeChanges(key, values)
        }
      },
    })
  }, [form, key, isFilledIn, storedChanges, baselinePayload])

  const restoreStoredChanges = () => {
    if (!storedChanges) return
    form.reset(storedChanges.values)
    setStoredChanges(undefined)
  }

  const discardStoredChanges = () => {
    if (key) removeStoredChanges(key)
    setStoredChanges(undefined)
  }

  // A reopened puntentelling starts out saved as it stands, berekening and all, until it's
  // saved again. Its payload is taken from the values the form starts from, so what doesn't
  // make it through the round trip doesn't count as a change.
  const reopenedSave = useMemo(
    () =>
      puntentelling && {
        payload: startPayload,
        resultaat: puntentelling.punten_resultaat,
      },
    [puntentelling, startPayload],
  )
  const currentSave = lastSave ?? reopenedSave

  // Stays until closed: after a long wait without signal it shouldn't be gone before it's read.
  // Only one at a time, however often saving is tried, and gone once saving works.
  const saveFailedToastId = useRef<string>(undefined)
  const dismissSaveFailedToast = () => {
    if (saveFailedToastId.current) dismissToast(saveFailedToastId.current)
    saveFailedToastId.current = undefined
  }
  const showSaveFailedToast = (title: string) => {
    dismissSaveFailedToast()
    saveFailedToastId.current = showToast({
      title,
      description: areChangesStored.current
        ? "De puntentelling is niet opgeslagen. Je invoer is bewaard op deze telefoon. Probeer het opnieuw zodra je bereik hebt."
        : "De puntentelling is niet opgeslagen. Ga niet terug en sluit de app niet, want dan ben je je invoer kwijt. Probeer het opnieuw zodra je bereik hebt.",
      severity: "error",
      persistent: true,
    })
  }

  const onSubmit = (values: GebruikersinvoerFormValues) => {
    // handleSubmit only validates the fields of the current step (the resultaat has none).
    if (findMissingFields(values, invoerwaarden).length > 0) {
      onMissingFields?.()
      return
    }

    // Without a connection saving can only fail, after a long wait; the input stays on the
    // device (see the stored changes above), so the user can save again once there's signal.
    if (!navigator.onLine) {
      showSaveFailedToast("Geen verbinding")
      return
    }

    const payload = mapFormValuesToPayload(values)
    savePuntentelling.mutate(
      { id: puntentellingId, payload },
      {
        onSuccess: (puntentelling) => {
          setLastSave({
            payload: JSON.stringify(payload),
            resultaat: puntentelling.punten_resultaat,
          })
          setSavedCompleted(puntentelling.completed)
          dismissSaveFailedToast()
          // Saved, so the kept input isn't needed any more. What's been changed during the
          // save hasn't been saved, so that's kept, under the saved puntentelling.
          if (bagId !== undefined) {
            removeStoredChanges(storedChangesKey(bagId, puntentellingId))
            const current = form.getValues()
            if (toPayloadJson(current) !== JSON.stringify(payload)) {
              storeChanges(storedChangesKey(bagId, puntentelling.id), current)
            }
          }
          if (puntentellingId === undefined) {
            setSavedId(puntentelling.id)
            // The url now names the new puntentelling, so reloading reopens it. `replace`, so
            // going back doesn't land on an empty new one.
            navigate(`/puntenteller/${bagId}/${puntentelling.id}`, {
              replace: true,
            })
          }
          showToast({
            title: "Puntenteller opgeslagen!",
            description: "De invoer is opgeslagen en de punten zijn berekend.",
            severity: "success",
          })
          onCalculated?.()
        },
        onError: () => showSaveFailedToast("Opslaan mislukt"),
      },
    )
  }

  const onMaakDefinitief = () => {
    if (puntentellingId === undefined) return

    maakDefinitief.mutate(puntentellingId, {
      onSuccess: ({ completed }) => {
        setSavedCompleted(completed)
        showToast({
          title: "Puntentelling definitief gemaakt",
          description: "De puntentelling is niet langer een concept.",
          severity: "success",
        })
      },
      onError: () => {
        showToast({
          title: "Definitief maken mislukt",
          description:
            "Er is iets misgegaan bij het definitief maken. Probeer het opnieuw.",
          severity: "error",
        })
      },
    })
  }

  return {
    form,
    invoerwaarden,
    /** Whether the form is still waiting for its start values. */
    isPending: isPending || !isFilledIn,
    isError,
    /** Whether the saved puntentelling in the url couldn't be fetched. */
    isPuntentellingError: Boolean(initialValues.isError),
    /** The saved puntentelling the form changes; none for a new one until it's saved. */
    puntentellingId,
    /** Whether the saved puntentelling is definitief; none for a new one until it's saved. */
    completed,
    onSubmit,
    isSubmitting: savePuntentelling.isPending,
    /** Input kept on the device from an earlier visit, waiting to be restored or discarded. */
    storedChanges,
    restoreStoredChanges,
    discardStoredChanges,
    onMaakDefinitief,
    isMaakDefinitiefPending: maakDefinitief.isPending,
    resultaat: currentSave?.resultaat,
    savedPayload: currentSave?.payload,
  }
}
