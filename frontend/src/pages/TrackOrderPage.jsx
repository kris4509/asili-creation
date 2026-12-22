import { useState } from 'react'
import apiClient from '../api/client'
import WhatsAppLink from '../components/WhatsAppLink'
import { formatKSh } from '../utils/format'

export default function TrackOrderPage() {
  const [orderRef, setOrderRef] = useState('')
  const [verification, setVerification] = useState('')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleTrack = async (e) => {
    e.preventDefault()
    setError('')
    setOrder(null)
    setLoading(true)
    try {
      const { data } = await apiClient.post('/orders/track/', {
        order_reference: orderRef.trim(),
        verification: verification.trim(),
      })
      setOrder(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Order not found. Check your reference and phone/email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 space-y-10">
      <div className="text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.24em] text-earth">Order Progress</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">Track Your Order</h1>
        <p className="text-sm text-charcoal-soft max-w-lg mx-auto">
          Enter your order reference and the phone number or email used at checkout.
        </p>
      </div>

      <form onSubmit={handleTrack} className="border border-sand bg-ivory-dark/40 p-7 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
            Order Reference *
            <input
              required
              type="text"
              placeholder="e.g. AC-2026-A1B2C3"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
            />
          </label>
          <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
            Phone Number or Email *
            <input
              required
              type="text"
              placeholder="07XX XXX XXX"
              value={verification}
              onChange={(e) => setVerification(e.target.value)}
              className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
            />
          </label>
        </div>
        {error && <p className="text-sm text-earth">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="bg-espresso text-ivory px-7 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-gold hover:text-espresso-ink transition-editorial disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Check Status'}
        </button>
      </form>

      {order && (
        <div className="border border-hairline bg-ivory p-7 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-bronze">Order {order.order_reference}</p>
              <h2 className="font-serif text-3xl text-charcoal mt-1">{order.status_display}</h2>
            </div>
            <WhatsAppLink
              message={`Hello Asili Creations, I am following up on order ${order.order_reference}.`}
              label="WhatsApp About Order"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-[11px] text-bronze uppercase tracking-[0.12em]">Total</p>
              <p className="tabular-nums font-medium mt-0.5 text-charcoal">{formatKSh(order.total_amount)}</p>
            </div>
            <div>
              <p className="text-[11px] text-bronze uppercase tracking-[0.12em]">Paid</p>
              <p className="tabular-nums font-medium mt-0.5 text-charcoal">{formatKSh(order.amount_paid)}</p>
            </div>
            <div>
              <p className="text-[11px] text-bronze uppercase tracking-[0.12em]">Balance</p>
              <p className="tabular-nums font-medium mt-0.5 text-charcoal">{formatKSh(order.outstanding_balance)}</p>
            </div>
            {order.production_estimated_completion && (
              <div>
                <p className="text-xs text-earth uppercase tracking-[0.12em]">Est. Ready</p>
                <p className="font-medium mt-0.5">{order.production_estimated_completion}</p>
              </div>
            )}
          </div>

          <div className="border-t border-sand/60 pt-4">
            <p className="text-xs uppercase tracking-[0.16em] text-earth mb-2">Items</p>
            <ul className="divide-y divide-sand/40 text-sm">
              {order.items.map((item, idx) => (
                <li key={idx} className="py-2 flex justify-between">
                  <span>
                    {item.product_name.replace(/^\[DEMO\]\s*/i, '')}
                    {item.size_label ? ` (${item.size_label})` : ''} &times; {item.quantity}
                  </span>
                  <span>{item.is_negotiated ? 'Negotiated' : formatKSh(item.line_total)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
