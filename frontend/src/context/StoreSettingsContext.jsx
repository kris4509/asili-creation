import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import apiClient from '../api/client'

const StoreSettingsContext = createContext({
  settings: {
    business_name: 'Asili Creations',
    tagline: 'African Roots. Timeless Elegance.',
    logo: null,
    whatsapp_number: '',
    contact_email: '',
    contact_phone: '',
    physical_address: 'Nakuru, Kenya',
    mpesa_enabled: false,
  },
  loading: true,
  refreshSettings: async () => {},
})

export function StoreSettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    business_name: 'Asili Creations',
    tagline: 'African Roots. Timeless Elegance.',
    logo: null,
    whatsapp_number: '',
    contact_email: '',
    contact_phone: '',
    physical_address: 'Nakuru, Kenya',
    mpesa_enabled: false,
  })
  const [loading, setLoading] = useState(true)

  const refreshSettings = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/settings/')
      setSettings((prev) => ({ ...prev, ...data }))
    } catch {
      // Keep safe brand defaults if API is momentarily unreachable
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshSettings()
  }, [refreshSettings])

  useEffect(() => {
    if (!settings.logo) return

    let favicon = document.querySelector('link[rel="icon"]')
    if (!favicon) {
      favicon = document.createElement('link')
      favicon.rel = 'icon'
      document.head.appendChild(favicon)
    }
    favicon.href = settings.logo
  }, [settings.logo])

  return (
    <StoreSettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </StoreSettingsContext.Provider>
  )
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext)
}
