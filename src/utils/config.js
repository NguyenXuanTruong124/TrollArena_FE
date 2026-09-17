/**
 * Centralized config - đọc tất cả biến môi trường từ .env
 * Sử dụng: import config from '@/utils/config'
 */
const config = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 10000,
  },
  app: {
    name: import.meta.env.VITE_APP_NAME || 'TrollArena',
    version: import.meta.env.VITE_APP_VERSION || '1.0.0',
  },
  payment: {
    returnUrl:
      import.meta.env.VITE_PAYMENT_RETURN_URL ||
      (typeof window !== 'undefined' ? `${window.location.origin}/payment/success` : 'https://truongnguyen.me/successfulpayment'),
    cancelUrl:
      import.meta.env.VITE_PAYMENT_CANCEL_URL ||
      (typeof window !== 'undefined' ? `${window.location.origin}/payment/cancel` : 'https://truongnguyen.me/payment/cancel'),
  },
}

export default config
