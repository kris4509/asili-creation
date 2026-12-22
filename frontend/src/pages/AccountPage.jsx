import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import apiClient from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatKSh } from '../utils/format'

export default function AccountPage() {
  const { user, loading, logout } = useAuth()
  const [orders, setOrders] = useState([])
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    if (!user) return
    apiClient
      .get('/orders/mine/')
      .then((res) => setOrders(res.data?.results || res.data || []))
      .catch(() => {})
      .finally(() => setFetching(false))
  }, [user])

  if (loading) {
    return <div className="max-w-5xl mx-auto px-5 py-20 text-charcoal-soft">Loading account...</div>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand/60 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-earth">My Account</p>
          <h1 className="font-serif text-4xl text-charcoal mt-1">
            {user.first_name || user.username}
          </h1>
          <p className="text-sm text-charcoal-soft mt-1">
            {user.phone} {user.email && `· ${user.email}`}
          </p>
        </div>
        <div className="flex gap-3">
          {user.is_staff && (
            <Link
              to="/admin"
              className="bg-earth text-ivory px-5 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-earth-dark"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="border border-sand px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-charcoal hover:border-charcoal"
          >
            Sign Out
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-3xl text-charcoal">Order History</h2>
        {fetching ? (
          <p className="text-sm text-charcoal-soft">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="border border-sand/60 py-12 text-center space-y-4">
            <p className="text-charcoal-soft">You have not placed any orders yet.</p>
            <Link to="/shop" className="inline-block border border-charcoal px-6 py-2.5 text-xs uppercase tracking-[0.18em]">
              Browse Shop
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border border-sand p-6 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="font-medium text-charcoal">{order.order_reference}</p>
                    <p className="text-xs text-earth uppercase tracking-[0.14em]">{order.status_display}</p>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    <p>Total: <span className="font-medium text-charcoal">{formatKSh(order.total_amount)}</span></p>
                    <p className="text-xs text-taupe">
                      Paid: {formatKSh(order.amount_paid)} · Balance: {formatKSh(order.outstanding_balance)}
                    </p>
                  </div>
                </div>
                {order.production_estimated_completion && (
                  <p className="text-xs text-earth">
                    Estimated production completion: {order.production_estimated_completion}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
