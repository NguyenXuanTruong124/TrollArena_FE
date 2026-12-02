import { createContext, useContext, useState, useCallback } from 'react'
import ToastContainer from '@/components/Toast'

const ToastContext = createContext(null)

/**
 * Bọc app/layout bằng ToastProvider để dùng useToastContext() ở bất kỳ page nào
 */
export function ToastProvider({ children }) {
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
    success: (message, title = 'Success')     => add({ type: 'success', title, message, duration: 3500 }),
    error:   (message, title = 'Error')       => add({ type: 'error',   title, message, duration: 5000 }),
    warning: (message, title = 'Warning')     => add({ type: 'warning', title, message, duration: 4000 }),
    info:    (message, title = 'Information') => add({ type: 'info',    title, message, duration: 4000 }),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onRemove={remove} />
    </ToastContext.Provider>
  )
}

/**
 * Hook để gọi toast từ bất kỳ component nào bên trong ToastProvider
 * 
 * @example
 * const toast = useToastContext()
 * toast.success('Lưu thành công!')
 * toast.error('Không thể kết nối máy chủ.')
 */
export function useToastContext() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToastContext must be used within <ToastProvider>')
  return ctx
}
