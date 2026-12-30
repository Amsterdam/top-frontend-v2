import { useCallback, useEffect, useRef, useState } from "react"

// TypeScript's DOM lib ships the event types of the Web Speech API but not the
// SpeechRecognition class itself, so we declare the minimal shape we use.
type SpeechRecognitionInstance = EventTarget & {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

const getSpeechRecognition = (): SpeechRecognitionConstructor | undefined => {
  if (typeof window === "undefined") return undefined
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const ERROR_MESSAGES: Partial<Record<SpeechRecognitionErrorCode, string>> = {
  "not-allowed": "Geen toegang tot microfoon.",
  "service-not-allowed": "Dicteren niet toegestaan.",
  "audio-capture": "Geen microfoon gevonden.",
  network: "Dicteren werkt alleen online.",
  "language-not-supported": "Nederlands niet ondersteund.",
}

type Options = {
  /** Called with each finalised piece of recognised text. */
  onResult: (transcript: string) => void
  lang?: string
}

export const useSpeechRecognition = ({ onResult, lang = "nl-NL" }: Options) => {
  const [isSupported] = useState(() => getSpeechRecognition() !== undefined)
  const [isListening, setIsListening] = useState(false)
  const [error, setError] = useState<string>()
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  // Keep the latest callback without restarting recognition on every render.
  const onResultRef = useRef(onResult)
  useEffect(() => {
    onResultRef.current = onResult
  }, [onResult])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  const start = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition()
    if (!SpeechRecognition || recognitionRef.current) return

    const recognition = new SpeechRecognition()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = false

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.trim()
        if (transcript) onResultRef.current(transcript)
      }
    }

    recognition.onerror = (event) => {
      // "aborted" and "no-speech" are not worth bothering the user with.
      if (event.error === "aborted" || event.error === "no-speech") return
      setError(ERROR_MESSAGES[event.error] ?? "Dicteren mislukt.")
    }

    recognition.onend = () => {
      recognitionRef.current = null
      setIsListening(false)
    }

    setError(undefined)
    recognitionRef.current = recognition
    try {
      recognition.start()
      setIsListening(true)
    } catch {
      recognitionRef.current = null
      setError("Dicteren kon niet starten.")
    }
  }, [lang])

  // Stop listening when the component using the hook unmounts.
  useEffect(() => () => recognitionRef.current?.abort(), [])

  return { isSupported, isListening, error, start, stop }
}
