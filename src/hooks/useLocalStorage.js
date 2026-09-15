import { useState, useEffect } from 'react'

/**
 * useLocalStorage - hook lưu state vào localStorage
 * @param {string} key - key trong localStorage
 * @param {*} initialValue - giá trị mặc định
 */
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.error('useLocalStorage read error:', error)
      return initialValue
    }
  })

  const setValue = (value) => {
    try {
      setStoredValue(value)
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      console.error('useLocalStorage write error:', error)
    }
  }

  return [storedValue, setValue]
}

export default useLocalStorage
