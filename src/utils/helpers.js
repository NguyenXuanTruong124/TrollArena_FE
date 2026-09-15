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
