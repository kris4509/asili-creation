import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { StoreSettingsProvider } from './context/StoreSettingsContext'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ShopPage from './pages/ShopPage'
import ProductDetailPage from './pages/ProductDetailPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import OrderConfirmationPage from './pages/OrderConfirmationPage'
import TrackOrderPage from './pages/TrackOrderPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import AccountPage from './pages/AccountPage'
import AdminDashboard from './pages/admin/AdminDashboard'

function StoreRoute({ children }) {
  return <Layout>{children}</Layout>
}

export default function App() {
  return (
    <StoreSettingsProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<StoreRoute><HomePage /></StoreRoute>} />
              <Route path="/shop" element={<StoreRoute><ShopPage /></StoreRoute>} />
              <Route path="/products/:slug" element={<StoreRoute><ProductDetailPage /></StoreRoute>} />
              <Route path="/about" element={<StoreRoute><AboutPage /></StoreRoute>} />
              <Route path="/contact" element={<StoreRoute><ContactPage /></StoreRoute>} />
              <Route path="/cart" element={<StoreRoute><CartPage /></StoreRoute>} />
              <Route path="/checkout" element={<StoreRoute><CheckoutPage /></StoreRoute>} />
              <Route path="/order-confirmation/:orderReference" element={<StoreRoute><OrderConfirmationPage /></StoreRoute>} />
              <Route path="/track-order" element={<StoreRoute><TrackOrderPage /></StoreRoute>} />
              <Route path="/login" element={<StoreRoute><LoginPage /></StoreRoute>} />
              <Route path="/register" element={<StoreRoute><RegisterPage /></StoreRoute>} />
              <Route path="/account" element={<StoreRoute><AccountPage /></StoreRoute>} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </StoreSettingsProvider>
  )
}
