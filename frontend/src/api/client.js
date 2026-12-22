import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getAuthTokens() {
  try {
    const raw = localStorage.getItem('asili_auth_tokens')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setAuthTokens(tokens) {
  if (tokens) {
    localStorage.setItem('asili_auth_tokens', JSON.stringify(tokens))
  } else {
    localStorage.removeItem('asili_auth_tokens')
  }
}

apiClient.interceptors.request.use((config) => {
  const tokens = getAuthTokens()
  if (tokens?.access) {
    config.headers.Authorization = `Bearer ${tokens.access}`
  }
  const cartToken = localStorage.getItem('asili_cart_token')
  if (cartToken) {
    config.headers['X-Cart-Token'] = cartToken
  }
  return config
})

export default apiClient
