/**
 * Formats Kenyan Shilling amounts cleanly without assuming decimals when whole.
 */
export function formatKSh(value) {
  const num = Number(value)
  if (Number.isNaN(num)) return 'KSh 0'
  return `KSh ${num.toLocaleString('en-KE', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

/**
 * Builds a direct wa.me WhatsApp link using the configurable business number.
 * Returns null if the owner has not yet configured a WhatsApp number.
 */
export function buildWhatsAppUrl(number, message = '') {
  const digits = String(number || '').replace(/\D/g, '')
  if (!digits) return null
  const text = encodeURIComponent(message)
  return text ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/${digits}`
}
