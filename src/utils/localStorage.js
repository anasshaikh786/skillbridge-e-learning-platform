export const getStoredJSON = (key, fallback = null, storage = localStorage) => {
  try {
    const value = storage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    storage.removeItem(key)
    return fallback
  }
}

export const setStoredJSON = (key, value, storage = localStorage) => {
  if (value === null || value === undefined) storage.removeItem(key)
  else storage.setItem(key, JSON.stringify(value))
}
