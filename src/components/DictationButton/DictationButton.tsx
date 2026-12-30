import { useCallback, useRef, useState } from "react"
import { IconButton, Paragraph } from "@amsterdam/design-system-react"
import {
  DeleteIcon,
  PauseIcon,
  UndoIcon,
} from "@amsterdam/design-system-react-icons"
import {
  useFormContext,
  useWatch,
  type FieldValues,
  type Path,
  type PathValue,
} from "react-hook-form"
import { useSpeechRecognition } from "@/hooks"
import { MicrophoneIcon } from "@/icons"
import { appendDictation } from "./appendDictation"
import styles from "./DictationButton.module.css"

type Props<TFieldValues extends FieldValues> = {
  /** Form field that dictated text is appended to. */
  name: Path<TFieldValues>
  /** Field label, used in the accessible button label. */
  fieldLabel?: string
  className?: string
}

/**
 * Small dictation button for a form field. Place it directly below the field.
 * Dictated text (Web Speech API) is appended to the field's current value.
 * Afterwards the user can undo the last dictation or clear the whole field.
 * Must be rendered inside a react-hook-form FormProvider; renders nothing in
 * browsers without speech recognition.
 */
export function DictationButton<TFieldValues extends FieldValues>({
  name,
  fieldLabel,
  className,
}: Props<TFieldValues>) {
  const { control, getValues, setValue, setFocus } =
    useFormContext<TFieldValues>()
  const value = (useWatch({ control, name }) as string | null | undefined) ?? ""

  // Field value before the current dictation started.
  const valueBeforeRef = useRef("")
  // Field value before and after the last dictation, used for "Opnieuw".
  const [lastDictation, setLastDictation] = useState<{
    before: string
    after: string
  }>()

  const updateField = useCallback(
    (next: string) =>
      setValue(name, next as PathValue<TFieldValues, Path<TFieldValues>>, {
        shouldDirty: true,
        shouldValidate: true,
      }),
    [setValue, name],
  )

  const handleResult = useCallback(
    (text: string) => {
      const current = (getValues(name) as string | null | undefined) ?? ""
      const next = appendDictation(current, text)
      updateField(next)
      setLastDictation({ before: valueBeforeRef.current, after: next })
    },
    [getValues, name, updateField],
  )

  const { isSupported, isListening, error, start, stop } = useSpeechRecognition(
    { onResult: handleResult },
  )

  const handleStart = () => {
    valueBeforeRef.current = value
    setLastDictation(undefined)
    start()
  }

  const handleUndo = () => {
    if (!lastDictation) return
    updateField(lastDictation.before)
    setLastDictation(undefined)
    // The button disappears, so move focus back to the field.
    setFocus(name)
  }

  const handleClear = () => {
    updateField("")
    setLastDictation(undefined)
    setFocus(name)
  }

  // Only offer "Opnieuw" while the field still holds exactly what the last
  // dictation produced, so it never reverts the user's own typing.
  const canUndo = !isListening && lastDictation?.after === value
  const canClear = !isListening && value.trim() !== ""

  if (!isSupported) return null

  const target = fieldLabel ? ` bij ${fieldLabel}` : ""

  return (
    <div className={`${styles.container} ${className ?? ""}`}>
      <IconButton
        label={isListening ? `Pauzeer dicteren${target}` : `Dicteer${target}`}
        svg={isListening ? PauseIcon : <MicrophoneIcon />}
        size="heading-1"
        onClick={isListening ? stop : handleStart}
        title={isListening ? "Pauzeren" : "Dicteren"}
        className={`${styles.button} ${isListening ? styles.listening : ""}`}
      />
      <div role="status">
        {error && <Paragraph className={styles.error}>{error}</Paragraph>}
        {!error && isListening && (
          <Paragraph>
            Aan het luisteren
            {/* Grows from one to six dots and starts over. */}
            <span className={styles.dots} aria-hidden="true">
              <span>.</span>
              <span>.</span>
              <span>.</span>
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </span>
          </Paragraph>
        )}
      </div>
      {(canUndo || canClear) && (
        <div className={styles.actions}>
          {canUndo && (
            <IconButton
              label={`Laatste dictaat ongedaan maken${target}`}
              title="Opnieuw"
              svg={UndoIcon}
              size="heading-1"
              onClick={handleUndo}
              className={styles.button}
            />
          )}
          {canClear && (
            <IconButton
              label={`Tekst leegmaken${target}`}
              title="Leegmaken"
              svg={DeleteIcon}
              size="heading-1"
              onClick={handleClear}
              className={styles.button}
            />
          )}
        </div>
      )}
    </div>
  )
}

export default DictationButton
