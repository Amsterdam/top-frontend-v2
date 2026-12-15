import { useEffect, useRef } from "react"
import { flushSync } from "react-dom"
import { useFieldArray, useFormContext, useWatch } from "react-hook-form"
import {
  Button,
  Grid,
  Heading,
  Paragraph,
} from "@amsterdam/design-system-react"
import { DeleteIcon, PlusIcon } from "@amsterdam/design-system-react-icons"
import { REQUIRED_MESSAGES } from "../fieldDefinitions"
import { decimalError } from "../helpers/decimal"
import {
  emptyVlak,
  formatM2,
  multiply,
  sumVlakken,
  vlakFieldName,
  vlakLabel,
  type VlakField,
} from "../helpers/oppervlakte"
import { DecimalInputControl } from "./DecimalInputControl"

type Props = {
  /** The form's room list this room is in. */
  name: "binnenruimtes" | "buitenruimtes"
  index: number
}

const GRID_CELL_SPAN_LENGTE_BREEDTE = { narrow: 2, medium: 2, wide: 2 } as const
const GRID_CELL_SPAN_OPPERVLAKTE = { narrow: 3, medium: 3, wide: 3 } as const
// The total sits under the rows' oppervlakte column, which starts after lengte and breedte
// (2 + 2 columns); at narrow the oppervlakte wraps onto its own line, at column 1.
const GRID_CELL_START_TOTAAL = { narrow: 1, medium: 5, wide: 5 } as const
const GRID_CELL_SPAN_TOEVOEGEN = { narrow: 4, medium: 4, wide: 4 } as const

/**
 * The oppervlakte of one added binnen- or buitenruimte: one or more lengte x breedte =
 * oppervlakte rows, added up into the ruimte's oppervlakte. Below more than one row, the total.
 */
export function OppervlakteFields({ name, index }: Props) {
  const { control, getValues, setValue } =
    useFormContext<GebruikersinvoerFormValues>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: `${name}.${index}.vlakken` as const,
  })
  const vlakken = useWatch({
    control,
    name: `${name}.${index}.vlakken` as const,
  })

  // The ruimte's oppervlakte (what the backend gets) is the rows' total, also when that's
  // emptied. A ruimte without rows (none in the form yet) keeps the oppervlakte it has.
  const total = sumVlakken(vlakken)
  const hasRows = fields.length > 0
  useEffect(() => {
    if (!hasRows || total === getValues(`${name}.${index}.oppervlakte`)) return
    setValue(`${name}.${index}.oppervlakte`, total)
  }, [hasRows, total, name, index, getValues, setValue])

  const isMultiple = fields.length > 1

  // The new row starts at its lengte, like an opened room (useFocusOpenRoom). Focused through
  // the DOM: TextInputControl puts its own ref on the input instead of RHF's, so append's
  // shouldFocus can't reach it.
  const addVlak = () => {
    const lengteName = `${name}.${index}.vlakken.${fields.length}.lengte`
    flushSync(() => append(emptyVlak(), { shouldFocus: false }))
    document.querySelector<HTMLElement>(`[name="${lengteName}"]`)?.focus()
  }

  return (
    <>
      <Grid.Cell span="all" appearance="transparent">
        <Heading level={3}>Oppervlakte</Heading>
        <Paragraph>
          Geef aan wat de oppervlakte is van de ruimte. Je mag de lengte en
          breedte invullen. Je kunt ook direct de oppervlakte invullen. Bestaat
          de ruimte uit meer delen, bijvoorbeeld een L-vorm? Voeg dan per deel
          een oppervlakte toe. Ruimte onder een schuin dak lager dan 1,5 meter
          telt niet mee in de oppervlakte.
        </Paragraph>
      </Grid.Cell>

      {fields.map((field, vlakIndex) => (
        <VlakFields
          key={field.id}
          name={name}
          index={index}
          vlakIndex={vlakIndex}
          rowCount={fields.length}
          onRemove={vlakIndex > 0 ? () => remove(vlakIndex) : undefined}
        />
      ))}

      <Grid.Cell
        start={1}
        span={GRID_CELL_SPAN_TOEVOEGEN}
        appearance="transparent"
      >
        <Button
          type="button"
          variant="tertiary"
          icon={PlusIcon}
          iconBefore
          onClick={addVlak}
        >
          Oppervlakte toevoegen
        </Button>
      </Grid.Cell>
      {isMultiple && (
        <Grid.Cell
          start={GRID_CELL_START_TOTAAL}
          span={GRID_CELL_SPAN_OPPERVLAKTE}
          appearance="transparent"
        >
          <Paragraph aria-live="polite">
            Totaal: <strong>{total === null ? "–" : formatM2(total)}</strong>
          </Paragraph>
        </Grid.Cell>
      )}
    </>
  )
}

type VlakFieldsProps = Props & {
  vlakIndex: number
  /** How many rows there are: the labels are numbered when it's more than one. */
  rowCount: number
  /** Only for the rows after the first one: a ruimte always has one. */
  onRemove?: () => void
}

/** One lengte x breedte = oppervlakte row; lengte x breedte fills in the oppervlakte. */
function VlakFields({
  name,
  index,
  vlakIndex,
  rowCount,
  onRemove,
}: VlakFieldsProps) {
  const { control, setValue } = useFormContext<GebruikersinvoerFormValues>()
  const lengteName = vlakFieldName(name, index, vlakIndex, "lengte")
  const breedteName = vlakFieldName(name, index, vlakIndex, "breedte")
  const oppervlakteName = vlakFieldName(name, index, vlakIndex, "oppervlakte")

  const [lengte, breedte] = useWatch({
    control,
    name: [lengteName, breedteName] as const,
  })

  // Lengte x breedte drive the oppervlakte, but it remains directly editable for rows where
  // only the oppervlakte itself is known. So only a change of the product overwrites it: not
  // opening a saved room, which would replace a typed-in oppervlakte.
  const product = multiply(lengte, breedte)
  const previousProduct = useRef(product)
  useEffect(() => {
    if (product === previousProduct.current) return
    previousProduct.current = product
    if (product === null) return

    setValue(oppervlakteName, product, { shouldValidate: true })
  }, [product, oppervlakteName, setValue])

  const label = (field: VlakField) => vlakLabel(field, vlakIndex, rowCount)
  const validate = (field: VlakField) => (value: unknown) =>
    decimalError(value, label(field))

  return (
    <>
      <Grid.Cell
        start={1}
        span={GRID_CELL_SPAN_LENGTE_BREEDTE}
        appearance="transparent"
        style={{ position: "relative" }}
      >
        <DecimalInputControl
          label={`${label("lengte")} (m)`}
          name={lengteName}
          registerOptions={{ validate: validate("lengte") }}
          inFieldSet
        />
        {/* Absolutely positioned so it doesn't take a grid column itself, which would push
            breedte onto the next row at the narrow breakpoint (4 columns: 2 + 1 + 2 > 4). */}
        <span
          aria-hidden
          style={{
            position: "absolute",
            insetInlineEnd: "calc(-1 * var(--ams-grid-column-gap) / 2)",
            insetBlockEnd: "0.75rem",
            transform: "translateX(50%)",
            fontFamily: "var(--ams-inputs-font-family)",
            fontSize: "var(--ams-inputs-font-size)",
          }}
        >
          x
        </span>
      </Grid.Cell>
      <Grid.Cell span={GRID_CELL_SPAN_LENGTE_BREEDTE} appearance="transparent">
        <DecimalInputControl
          label={`${label("breedte")} (m)`}
          name={breedteName}
          registerOptions={{ validate: validate("breedte") }}
          inFieldSet
        />
      </Grid.Cell>
      <Grid.Cell span={GRID_CELL_SPAN_OPPERVLAKTE} appearance="transparent">
        <DecimalInputControl
          label={`${label("oppervlakte")} (m²)`}
          name={oppervlakteName}
          registerOptions={{
            required: REQUIRED_MESSAGES.oppervlakte,
            validate: validate("oppervlakte"),
          }}
          inFieldSet
        />
      </Grid.Cell>
      {onRemove && (
        <Grid.Cell span={1} appearance="transparent">
          <Button
            onClick={onRemove}
            icon={DeleteIcon}
            variant="tertiary"
            title={`${label("oppervlakte")} verwijderen`}
          />
        </Grid.Cell>
      )}
    </>
  )
}
