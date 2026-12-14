import { createContext } from "react"
import type { ToastMessage } from "./types"

export type ToastContextValue = {
  /** Returns the toast's id, e.g. to dismiss a persistent one. */
  showToast: (toast: Omit<ToastMessage, "id">) => string
  dismissToast: (id: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
