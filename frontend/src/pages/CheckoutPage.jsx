import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import apiClient from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useStoreSettings } from '../context/StoreSettingsContext'
import { formatKSh } from '../utils/format'

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, refreshCart } = useCart()
  const { settings } = useStoreSettings()

  const [zones, setZones] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    county: 'Nakuru',
    town: 'Nakuru',
    estate_area: '',
    delivery_instructions: '',
    delivery_preference: 'asili_delivery',
    delivery_zone_id: '',
    payment_preference: 'mpesa',
  })

  useEffect(() => {
    apiClient.get('/delivery/zones/').then((res) => setZones(res.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username,
        customer_phone: prev.customer_phone || user.phone || '',
        customer_email: prev.customer_email || user.email || '',
        county: prev.county || user.default_county || 'Nakuru',
        town: prev.town || user.default_town || 'Nakuru',
      }))
    }
  }, [user])

  const selectedZone = zones.find((z) => String(z.id) === String(form.delivery_zone_id))
  const deliveryFee =
    form.delivery_preference === 'asili_delivery' && selectedZone ? Number(selectedZone.charge) : 0
  const estimatedTotal = Number(cart.subtotal || 0) + deliveryFee

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { data } = await apiClient.post('/orders/checkout/', form)
      await refreshCart()
      navigate(`/order-confirmation/${data.order_reference}`, { state: { order: data } })
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not place your order. Please review your details.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-24 text-center space-y-5">
        <h1 className="font-serif text-3xl text-charcoal">Your cart is empty</h1>
        <Link to="/shop" className="inline-block border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.18em]">
          Return to Shop
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
      <div className="border-b border-sand/60 pb-6 mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-earth">Order Request</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-charcoal mt-1">Submit Order Request</h1>
          <p className="text-xs text-charcoal-soft mt-2 max-w-xl">
            Most pieces are handmade to order in Nakuru. Submit your request below — we will confirm final pricing, production timing, delivery, and payment directly via WhatsApp.
          </p>
        </div>
        {!user && (
          <p className="text-xs text-charcoal-soft">
            No account needed to submit a request.{' '}
            <Link to="/login" className="text-earth underline underline-offset-4">
              Sign in
            </Link>{' '}
            if you have one.
          </p>
        )}
      </div>

      {error && (
        <div className="mb-6 border border-earth bg-ivory-dark px-4 py-3 text-sm text-charcoal">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-charcoal border-b border-sand/60 pb-2">
              Contact Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
                Full Name *
                <input
                  required
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
                />
              </label>
              <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
                Phone Number (M-Pesa / WhatsApp) *
                <input
                  required
                  type="tel"
                  placeholder="07XX XXX XXX"
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Email Address (Optional — for order confirmation and reference recovery)
              <input
                type="email"
                value={form.customer_email}
                onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
              />
            </label>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-charcoal border-b border-sand/60 pb-2">
              Delivery Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
                County *
                <input
                  required
                  type="text"
                  value={form.county}
                  onChange={(e) => setForm({ ...form, county: e.target.value })}
                  className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
                />
              </label>
              <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
                Town *
                <input
                  required
                  type="text"
                  value={form.town}
                  onChange={(e) => setForm({ ...form, town: e.target.value })}
                  className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Estate / Area
              <input
                type="text"
                value={form.estate_area}
                onChange={(e) => setForm({ ...form, estate_area: e.target.value })}
                className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
              />
            </label>

            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Delivery Preference
              <select
                value={form.delivery_preference}
                onChange={(e) => setForm({ ...form, delivery_preference: e.target.value })}
                className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
              >
                <option value="asili_delivery">Delivery by Asili Creations (Nakuru local zones)</option>
                <option value="individual_quote">Outside Nakuru — Individual delivery quotation</option>
                <option value="pickup">Collection / Pickup</option>
              </select>
            </label>

            {form.delivery_preference === 'asili_delivery' && zones.length > 0 && (
              <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
                Local Delivery Zone (Nakuru)
                <select
                  value={form.delivery_zone_id}
                  onChange={(e) => setForm({ ...form, delivery_zone_id: e.target.value })}
                  className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
                >
                  <option value="">Select zone or confirm later</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} — {Number(z.charge) > 0 ? formatKSh(z.charge) : 'Charge confirmed personally'}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
              Delivery Instructions
              <textarea
                rows={3}
                value={form.delivery_instructions}
                onChange={(e) => setForm({ ...form, delivery_instructions: e.target.value })}
                className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
              />
            </label>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-charcoal border-b border-sand/60 pb-2">
              Payment Preference
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { id: 'mpesa', label: 'M-Pesa (Confirmed via WhatsApp — online payment disabled)' },
                { id: 'agreed', label: 'Deposit / Partial / Agreed Terms' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm({ ...form, payment_preference: opt.id })}
                  className={`border px-4 py-3 text-left transition-colors ${
                    form.payment_preference === opt.id
                      ? 'border-charcoal bg-ivory-dark text-charcoal font-medium'
                      : 'border-sand text-charcoal-soft hover:border-charcoal'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-charcoal-soft leading-relaxed">
              {settings?.default_payment_note}
            </p>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="border border-sand bg-ivory-dark/40 p-7 space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl text-charcoal border-b border-sand/60 pb-3">
              Order Summary
            </h2>
            <ul className="divide-y divide-sand/40 text-sm">
              {cart.items.map((item) => (
                <li key={item.id} className="py-3 flex justify-between gap-4">
                  <div>
                    <p className="text-charcoal font-medium">
                      {item.product_name.replace(/^\[DEMO\]\s*/i, '')}
                    </p>
                    <p className="text-xs text-charcoal-soft">
                      {item.size_label ? `${item.size_label} · ` : ''}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0">
                    {item.is_negotiated ? 'Negotiated' : formatKSh(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-sand/60 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-taupe">Subtotal</span>
                <span className="tabular-nums">{formatKSh(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Delivery</span>
                <span className="tabular-nums">
                  {form.delivery_preference === 'individual_quote'
                    ? 'Quoted individually'
                    : deliveryFee > 0
                    ? formatKSh(deliveryFee)
                    : 'Confirmed personally'}
                </span>
              </div>
              <div className="flex justify-between text-base font-medium border-t border-hairline pt-3">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatKSh(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-espresso text-ivory py-4 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-gold hover:text-espresso-ink transition-editorial disabled:opacity-60"
            >
              {submitting ? 'Submitting Request...' : 'Submit Order Request'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  )
}
