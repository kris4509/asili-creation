import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import apiClient from '../api/client'
import WhatsAppLink from '../components/WhatsAppLink'
import { formatKSh } from '../utils/format'
import { getSavedOrderReferences } from '../utils/orderReferences'

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams()
  const [orderRef, setOrderRef] = useState(searchParams.get('ref') || '')
  const [verification, setVerification] = useState('')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [savedReferences, setSavedReferences] = useState([])
  const [savedReferencesError, setSavedReferencesError] = useState('')
  const [recoveryStep, setRecoveryStep] = useState('closed')
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [recoveryBusy, setRecoveryBusy] = useState(false)
  const [recoveryError, setRecoveryError] = useState('')
  const [recoveryMessage, setRecoveryMessage] = useState('')
  const [recoveredOrders, setRecoveredOrders] = useState([])

  useEffect(() => {
    const result = getSavedOrderReferences()
    setSavedReferences(result.references)
    setSavedReferencesError(result.error)
  }, [])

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

  const requestRecoveryCode = async (e) => {
    e.preventDefault()
    setRecoveryError('')
    setRecoveryMessage('')
    setRecoveryBusy(true)
    try {
      const { data } = await apiClient.post('/orders/recover/request/', {
        email: recoveryEmail.trim(),
      })
      setRecoveryStep('verify')
      setRecoveryMessage(data.detail)
    } catch (err) {
      setRecoveryError(err.response?.data?.detail || 'Could not request an email recovery code.')
    } finally {
      setRecoveryBusy(false)
    }
  }

  const verifyRecoveryCode = async (e) => {
    e.preventDefault()
    setRecoveryError('')
    setRecoveryMessage('')
    setRecoveryBusy(true)
    try {
      const { data } = await apiClient.post('/orders/recover/verify/', {
        email: recoveryEmail.trim(),
        code: recoveryCode.trim(),
      })
      setRecoveredOrders(data.orders || [])
      setRecoveryMessage(
        data.orders?.length
          ? 'Select an order below, then check its status using your email.'
          : 'No orders were found for that email.'
      )
    } catch (err) {
      setRecoveryError(err.response?.data?.detail || 'The recovery code could not be verified.')
    } finally {
      setRecoveryBusy(false)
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
        {savedReferences.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.14em] text-earth">References saved in this browser</p>
            <div className="flex flex-wrap gap-2">
              {savedReferences.map((reference) => (
                <button
                  key={reference}
                  type="button"
                  onClick={() => setOrderRef(reference)}
                  className={`border px-3 py-1.5 text-xs ${
                    orderRef === reference ? 'border-earth text-earth' : 'border-sand text-charcoal'
                  }`}
                >
                  {reference}
                </button>
              ))}
            </div>
            <p className="text-xs text-charcoal-soft">You’ll still need the phone number or email used at checkout to view an order.</p>
          </div>
        )}
        {savedReferencesError && <p role="status" className="text-xs text-earth">{savedReferencesError}</p>}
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

      <section className="border border-hairline bg-ivory p-6 space-y-4">
        <div>
          <h2 className="font-serif text-2xl text-charcoal">Forgot your reference?</h2>
          <p className="text-sm text-charcoal-soft mt-1">
            If you added an email at checkout, we can send a one-time code to find your order references.
          </p>
        </div>
        {recoveryStep === 'closed' ? (
          <button
            type="button"
            onClick={() => setRecoveryStep('request')}
            className="border border-charcoal/30 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-charcoal hover:border-bronze hover:text-bronze"
          >
            Recover by Email
          </button>
        ) : recoveryStep === 'request' ? (
          <form onSubmit={requestRecoveryCode} className="space-y-3">
            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Checkout Email *
              <input
                required
                type="email"
                autoComplete="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
              />
            </label>
            <button
              type="submit"
              disabled={recoveryBusy}
              className="bg-espresso text-ivory px-6 py-2.5 text-[11px] uppercase tracking-[0.16em] disabled:opacity-60"
            >
              {recoveryBusy ? 'Sending...' : 'Send Recovery Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyRecoveryCode} className="space-y-3">
            <p className="text-sm text-charcoal-soft">
              Enter the six-digit code sent to <span className="font-medium">{recoveryEmail}</span>.
            </p>
            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Recovery Code *
              <input
                required
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full sm:max-w-xs bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal tracking-[0.2em] focus:outline-none focus:border-charcoal"
              />
            </label>
            <button
              type="submit"
              disabled={recoveryBusy}
              className="bg-espresso text-ivory px-6 py-2.5 text-[11px] uppercase tracking-[0.16em] disabled:opacity-60"
            >
              {recoveryBusy ? 'Checking...' : 'Find My Orders'}
            </button>
          </form>
        )}
        {recoveryMessage && <p role="status" className="text-sm text-earth">{recoveryMessage}</p>}
        {recoveryError && <p role="alert" className="text-sm text-red-700">{recoveryError}</p>}
        {recoveredOrders.length > 0 && (
          <ul className="divide-y divide-sand/60 border-t border-sand/60">
            {recoveredOrders.map((recoveredOrder) => (
              <li key={recoveredOrder.order_reference} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm text-charcoal">
                  {recoveredOrder.order_reference} · {recoveredOrder.status_display}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOrderRef(recoveredOrder.order_reference)
                    setVerification(recoveryEmail.trim())
                  }}
                  className="text-xs text-earth underline underline-offset-4"
                >
                  Use this reference
                </button>
              </li>
            ))}
          </ul>
        )}
        {recoveryStep === 'verify' && (
          <button
            type="button"
            onClick={() => {
              setRecoveryStep('request')
              setRecoveryCode('')
              setRecoveryError('')
              setRecoveryMessage('')
              setRecoveredOrders([])
            }}
            className="text-xs text-charcoal-soft underline underline-offset-4"
          >
            Use a different email
          </button>
        )}
      </section>

      {order && (
        <div className="border border-hairline bg-ivory p-7 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-bronze">Order {order.order_reference}</p>
              <h2 className="font-serif text-3xl text-charcoal mt-1">{order.status_display}</h2>
              <p className="text-xs uppercase tracking-[0.14em] text-bronze mt-1">
                Payment: {order.payment_status_display || 'Unpaid'}
              </p>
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
