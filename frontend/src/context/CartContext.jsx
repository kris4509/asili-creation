import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import apiClient from '../api/client'

const CartContext = createContext({
  cart: { items: [], item_count: 0, subtotal: '0.00', has_negotiated_items: false },
  loading: false,
  refreshCart: async () => {},
  addToCart: async () => {},
  updateItem: async () => {},
  removeItem: async () => {},
  clearCart: async () => {},
})

export function CartProvider({ children }) {
  const [cart, setCart] = useState({
    items: [],
    item_count: 0,
    subtotal: '0.00',
    has_negotiated_items: false,
  })
  const [loading, setLoading] = useState(false)

  const syncToken = (data) => {
    if (data?.cart_token) {
      localStorage.setItem('asili_cart_token', data.cart_token)
    }
    setCart(data)
  }

  const refreshCart = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/cart/')
      syncToken(data)
    } catch {
      // leave current cart state
    }
  }, [])

  useEffect(() => {
    refreshCart()
  }, [refreshCart])

  const addToCart = async ({ product_id, size_id, quantity = 1 }) => {
    setLoading(true)
    try {
      const { data } = await apiClient.post('/cart/items/', { product_id, size_id, quantity })
      syncToken(data)
      return data
    } finally {
      setLoading(false)
    }
  }

  const updateItem = async (itemId, payload) => {
    setLoading(true)
    try {
      const { data } = await apiClient.patch(`/cart/items/${itemId}/`, payload)
      syncToken(data)
      return data
    } finally {
      setLoading(false)
    }
  }

  const removeItem = async (itemId) => {
    setLoading(true)
    try {
      const { data } = await apiClient.delete(`/cart/items/${itemId}/`)
      syncToken(data)
      return data
    } finally {
      setLoading(false)
    }
  }

  const clearCart = async () => {
    setLoading(true)
    try {
      const { data } = await apiClient.delete('/cart/')
      syncToken(data)
      return data
    } finally {
      setLoading(false)
    }
  }

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addToCart, updateItem, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
