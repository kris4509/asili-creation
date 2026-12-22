import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import apiClient, { getAuthTokens, setAuthTokens } from '../api/client'

const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    const tokens = getAuthTokens()
    if (!tokens?.access) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await apiClient.get('/auth/profile/')
      setUser(data)
    } catch {
      setAuthTokens(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  const login = async (username, password) => {
    const { data } = await apiClient.post('/auth/login/', { username, password })
    setAuthTokens(data)
    await refreshProfile()
    return data
  }

  const register = async (payload) => {
    const { data } = await apiClient.post('/auth/register/', payload)
    setAuthTokens(data.tokens)
    setUser(data.user)
    return data
  }

  const logout = async () => {
    const tokens = getAuthTokens()
    try {
      if (tokens?.refresh) {
        await apiClient.post('/auth/logout/', { refresh: tokens.refresh })
      }
    } catch {
      // ignore network error on logout
    }
    setAuthTokens(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
