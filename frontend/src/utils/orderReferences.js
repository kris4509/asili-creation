const STORAGE_KEY = 'asili_recent_order_references'
const MAX_SAVED_REFERENCES = 10

export function saveOrderReference(orderReference) {
  const reference = String(orderReference || '').trim().toUpperCase()
  if (!reference) {
    return { saved: false, error: 'No order reference was provided.' }
  }

  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    const references = Array.isArray(stored)
      ? stored.filter((value) => typeof value === 'string')
      : []
    const updated = [
      reference,
      ...references.filter((value) => value.toUpperCase() !== reference),
    ].slice(0, MAX_SAVED_REFERENCES)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    return { saved: true, error: '' }
  } catch {
    return { saved: false, error: 'This browser could not save the order reference.' }
  }
}

export function getSavedOrderReferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return {
      references: Array.isArray(stored)
        ? stored.filter((value) => typeof value === 'string')
        : [],
      error: '',
    }
  } catch {
    return {
      references: [],
      error: 'Saved references are unavailable in this browser.',
    }
  }
}
