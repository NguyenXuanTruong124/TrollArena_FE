/**
 * formatDate - định dạng ngày tháng
 * @param {string|Date} date
 * @param {string} locale
 */
export const formatDate = (date, locale = 'vi-VN') => {
  return new Date(date).toLocaleDateString(locale)
}

/**
 * formatCurrency - định dạng tiền tệ
 * @param {number} amount
 * @param {string} currency
 */
export const formatCurrency = (amount, currency = 'VND') => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(amount)
}

/**
 * truncateText - cắt ngắn chuỗi
 * @param {string} text
 * @param {number} maxLength
 */
export const truncateText = (text, maxLength = 100) => {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

/**
 * debounce - trì hoãn function
 */
export const debounce = (fn, delay = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

/**
 * getFriendlyErrorMessage - sanitize API / Axios errors into user-friendly English text
 * @param {any} err
 * @param {string} fallback
 */
export const getFriendlyErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  if (!err) return fallback

  if (!err.response) {
    if (err.isAxiosError || err.code === 'ERR_NETWORK' || err.code === 'ECONNABORTED') {
      return 'Unable to connect to the server. Please check your internet connection and try again.'
    }
    return fallback
  }

  const status = err.response.status
  if (status >= 500) {
    return fallback
  }

  if (status >= 400 && status < 500) {
    const rawMsg = err.response.data?.message
    let candidate = ''

    if (Array.isArray(rawMsg)) {
      candidate = rawMsg.filter((item) => typeof item === 'string' && item.trim()).join(', ').trim()
    } else if (typeof rawMsg === 'string') {
      candidate = rawMsg.trim()
    }

    if (
      candidate &&
      !/prisma|econnrefused|enotfound|sqlstate|syntax error/i.test(candidate)
    ) {
      return candidate
    }
  }

  return fallback
}
