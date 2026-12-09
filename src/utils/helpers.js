export const formatDate = (date, locale = 'en-US') => {
  return new Date(date).toLocaleDateString(locale)
}

export const formatCurrency = (amount, currency = 'VND') => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
}

export const truncateText = (text, maxLength = 100) => {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

export const debounce = (fn, delay = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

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
