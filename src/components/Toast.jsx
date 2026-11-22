import { useState, useCallback, useEffect, useRef } from 'react'
import { CheckCircle, WarningCircle, Info, X, Warning } from '@phosphor-icons/react'
import './Toast.css'

/* ── Individual Toast Item ───────────────────────────────── */
function ToastItem({ toast, onRemove }) {
  const timerRef = useRef(null)

  useEffect(() => {
    if (toast.duration !== Infinity) {
      timerRef.current = setTimeout(() => onRemove(toast.id), toast.duration ?? 4000)
    }
    return () => clearTimeout(timerRef.current)
  }, [toast.id, toast.duration, onRemove])

  const icons = {
    success: <CheckCircle size={18} weight="fill" />,
    error:   <WarningCircle size={18} weight="fill" />,
    warning: <Warning size={18} weight="fill" />,
    info:    <Info size={18} weight="fill" />,
  }

  return (
    <div className={`toast toast-${toast.type ?? 'info'}`} role="alert" aria-live="assertive">
      <span className="toast-icon">{icons[toast.type] ?? icons.info}</span>
      <div className="toast-body">
        {toast.title && <div className="toast-title">{toast.title}</div>}
        {toast.message && <div className="toast-message">{toast.message}</div>}
      </div>
      <button
        className="toast-close"
        onClick={() => onRemove(toast.id)}
        aria-label="Close notification"
      >
        <X size={14} />
      </button>
      {toast.duration !== Infinity && (
        <div
          className="toast-progress"
          style={{ animationDuration: `${toast.duration ?? 4000}ms` }}
        />
      )}
    </div>
  )
}

/* ── Toast Container ─────────────────────────────────────── */
export default function ToastContainer({ toasts, onRemove }) {
  if (!toasts.length) return null
  return (
    <div className="toast-container" aria-label="Notifications">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  )
}

/* ── useToast hook ───────────────────────────────────────── */
export function useToast() {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const add = useCallback(({ type = 'info', title, message, duration = 4000 }) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, type, title, message, duration }])
    return id
  }, [])

  const toast = {
    success: (message, title = 'Success', duration = 3500) =>
      add({ type: 'success', title, message, duration }),
    error: (message, title = 'Error', duration = 5000) =>
      add({ type: 'error', title, message, duration }),
    warning: (message, title = 'Warning', duration = 4000) =>
      add({ type: 'warning', title, message, duration }),
    info: (message, title = 'Info', duration = 4000) =>
      add({ type: 'info', title, message, duration }),
  }

  return { toasts, remove, toast }
}
