import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Truck,
  Users,
} from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import apiClient from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useStoreSettings } from '../../context/StoreSettingsContext'
import { formatKSh } from '../../utils/format'

const ORDER_STATUSES = [
  ['pending_confirmation', 'Pending Confirmation'],
  ['confirmed', 'Confirmed'],
  ['in_production', 'In Production'],
  ['ready_for_delivery', 'Ready for Delivery'],
  ['out_for_delivery', 'Out for Delivery'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
]

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth()
  const { refreshSettings } = useStoreSettings()
  const [tab, setTab] = useState('overview')

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-ivory text-earth">Loading...</div>
  }
  if (!user || !user.is_staff) {
    return <Navigate to="/login" replace />
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'catalog', label: 'Categories & Sizes', icon: Tag },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'delivery', label: 'Delivery Zones', icon: Truck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      <aside className="lg:w-64 bg-sapphire-dark text-white shrink-0 p-6 flex flex-col border-r border-sapphire">
        <div className="border-b border-white/15 pb-5 mb-6">
          <p className="font-serif text-2xl tracking-wide text-white">Asili Creations</p>
          <p className="text-[10px] uppercase tracking-[0.22em] text-gold mt-1">Owner Dashboard</p>
        </div>

        <nav className="space-y-1 flex-1">
          {tabs.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs uppercase tracking-[0.14em] text-left transition-colors ${
                  active
                    ? 'bg-sapphire text-white border-l-2 border-gold font-medium'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <Link
          to="/"
          className="mt-8 pt-4 border-t border-white/15 text-xs uppercase tracking-[0.16em] text-gold hover:text-white flex items-center gap-2"
        >
          <BarChart3 className="w-4 h-4" /> View Storefront
        </Link>
      </aside>

      <main className="flex-1 p-6 sm:p-10 overflow-x-hidden bg-ivory">
        {tab === 'overview' && <OverviewTab />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'products' && <ProductsTab />}
        {tab === 'catalog' && <CatalogMetaTab />}
        {tab === 'payments' && <PaymentsTab />}
        {tab === 'delivery' && <DeliveryTab />}
        {tab === 'customers' && <CustomersTab />}
        {tab === 'settings' && <SettingsTab onSaved={refreshSettings} />}
      </main>
    </div>
  )
}

function OverviewTab() {
  const [data, setData] = useState(null)

  useEffect(() => {
    apiClient.get('/admin/overview/').then((res) => setData(res.data)).catch(() => {})
  }, [])

  if (!data) return <p className="text-sm text-earth">Loading dashboard metrics...</p>

  const cards = [
    { label: 'Total Orders', value: data.total_orders },
    { label: 'New Orders', value: data.new_orders },
    { label: 'In Production', value: data.in_production },
    { label: 'Awaiting Delivery', value: data.awaiting_delivery },
    { label: 'Completed Orders', value: data.completed_orders },
    { label: 'Recorded Sales (Gross)', value: formatKSh(data.total_recorded_sales) },
    { label: 'Payments Received', value: formatKSh(data.total_payments_received) },
    { label: 'Outstanding Balances', value: formatKSh(data.outstanding_balances) },
  ]

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-earth">Summary</p>
        <h1 className="font-serif text-4xl text-charcoal mt-1">Dashboard Overview</h1>
        <p className="text-xs text-charcoal-soft mt-1">{data.note}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-border border-t-2 border-t-sapphire p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate">{c.label}</p>
            <p className="font-serif text-3xl text-navy mt-2">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-border p-6">
          <h2 className="font-serif text-2xl text-navy mb-4">Orders by Status</h2>
          {data.orders_by_status?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.orders_by_status}>
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F3D91" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate">No orders recorded yet.</p>
          )}
        </div>

        <div className="bg-white border border-border p-6">
          <h2 className="font-serif text-2xl text-charcoal mb-4">Best-Selling Products</h2>
          {data.best_selling_products?.length ? (
            <ul className="divide-y divide-sand/50 text-sm">
              {data.best_selling_products.map((p) => (
                <li key={p.product_name} className="py-2.5 flex justify-between gap-4">
                  <span>{p.product_name.replace(/^\[DEMO\]\s*/i, '')}</span>
                  <span className="text-earth font-medium">{p.units_sold} pcs · {formatKSh(p.revenue)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-charcoal-soft">No sales recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [showManual, setShowManual] = useState(false)
  const [manual, setManual] = useState({
    customer_name: '',
    customer_phone: '',
    county: 'Nakuru',
    town: 'Nakuru',
    product_name: '',
    size_label: '',
    quantity: 1,
    unit_price: '',
    delivery_fee: '0',
  })

  const loadOrders = useCallback(() => {
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    if (search) params.set('search', search)
    apiClient.get(`/admin/orders/?${params.toString()}`).then((res) => setOrders(res.data?.results || res.data || [])).catch(() => {})
  }, [filter, search])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const [expandedId, setExpandedId] = useState(null)
  const [complaintForm, setComplaintForm] = useState({ reason: '', details: '', resolution: '', refund_amount: '0', refund_status: 'pending' })
  const [deliveryForm, setDeliveryForm] = useState({ status: 'pending', expected_date: '', charge: '0', agreed_arrangement: '', notes: '' })
  const [priceEdits, setPriceEdits] = useState({})
  const [priceDeliveryFee, setPriceDeliveryFee] = useState('0')
  const [priceNote, setPriceNote] = useState('')

  const toggleExpand = (order) => {
    if (expandedId === order.id) {
      setExpandedId(null)
      return
    }
    setExpandedId(order.id)
    const dr = order.delivery_record || {}
    setDeliveryForm({
      status: dr.status || 'pending',
      expected_date: dr.expected_date || '',
      charge: dr.charge ?? order.delivery_fee ?? '0',
      agreed_arrangement: dr.agreed_arrangement || '',
      notes: dr.notes || '',
    })
    const initialPrices = {}
    ;(order.items || []).forEach((it) => {
      initialPrices[it.id] = it.unit_price ?? ''
    })
    setPriceEdits(initialPrices)
    setPriceDeliveryFee(order.delivery_fee ?? '0')
    setPriceNote('')
    setComplaintForm({ reason: '', details: '', resolution: '', refund_amount: '0', refund_status: 'pending' })
  }

  const savePricing = async (order) => {
    const items = (order.items || [])
      .filter((it) => priceEdits[it.id] !== '' && priceEdits[it.id] !== undefined)
      .map((it) => ({ id: it.id, unit_price: priceEdits[it.id] }))
    await apiClient.patch(`/admin/orders/${order.id}/adjust-pricing/`, {
      items,
      delivery_fee: priceDeliveryFee,
      note: priceNote,
    })
    setPriceNote('')
    loadOrders()
  }

  const saveDelivery = async (orderId) => {
    await apiClient.patch(`/admin/orders/${orderId}/delivery/`, {
      ...deliveryForm,
      expected_date: deliveryForm.expected_date || null,
    })
    loadOrders()
  }

  const submitComplaint = async (e, orderId) => {
    e.preventDefault()
    if (!complaintForm.reason.trim()) return
    await apiClient.post(`/admin/orders/${orderId}/complaints/`, {
      ...complaintForm,
      refund_amount: complaintForm.refund_amount || '0',
    })
    setComplaintForm({ reason: '', details: '', resolution: '', refund_amount: '0', refund_status: 'pending' })
    loadOrders()
  }

  const updateStatus = async (orderId, newStatus) => {
    await apiClient.post(`/admin/orders/${orderId}/update-status/`, { status: newStatus })
    loadOrders()
  }

  const updateEstDate = async (orderId, dateVal) => {
    await apiClient.patch(`/admin/orders/${orderId}/`, { production_estimated_completion: dateVal || null })
    loadOrders()
  }

  const createManual = async (e) => {
    e.preventDefault()
    await apiClient.post('/admin/orders/', {
      customer_name: manual.customer_name,
      customer_phone: manual.customer_phone,
      county: manual.county,
      town: manual.town,
      delivery_fee: manual.delivery_fee || '0',
      items: [
        {
          product_name: manual.product_name,
          size_label: manual.size_label,
          quantity: Number(manual.quantity) || 1,
          unit_price: manual.unit_price || null,
        },
      ],
    })
    setShowManual(false)
    setManual({ customer_name: '', customer_phone: '', county: 'Nakuru', town: 'Nakuru', product_name: '', size_label: '', quantity: 1, unit_price: '', delivery_fee: '0' })
    loadOrders()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-earth">Management</p>
          <h1 className="font-serif text-4xl text-charcoal mt-1">Orders</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="inline-flex items-center gap-2 bg-charcoal text-ivory px-5 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-earth"
        >
          <Plus className="w-4 h-4" /> Manual / WhatsApp Order
        </button>
      </div>

      {showManual && (
        <form onSubmit={createManual} className="border border-sand bg-ivory-dark/50 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <input required placeholder="Customer Name *" value={manual.customer_name} onChange={(e) => setManual({ ...manual, customer_name: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input required placeholder="Phone Number *" value={manual.customer_phone} onChange={(e) => setManual({ ...manual, customer_phone: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input placeholder="Town" value={manual.town} onChange={(e) => setManual({ ...manual, town: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input required placeholder="Product Name *" value={manual.product_name} onChange={(e) => setManual({ ...manual, product_name: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input placeholder="Size (e.g. 10 inches)" value={manual.size_label} onChange={(e) => setManual({ ...manual, size_label: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input type="number" min={1} placeholder="Qty" value={manual.quantity} onChange={(e) => setManual({ ...manual, quantity: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input type="number" step="0.01" placeholder="Agreed Unit Price (KSh)" value={manual.unit_price} onChange={(e) => setManual({ ...manual, unit_price: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input type="number" step="0.01" placeholder="Delivery Fee (KSh)" value={manual.delivery_fee} onChange={(e) => setManual({ ...manual, delivery_fee: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <button type="submit" className="bg-earth text-ivory px-4 py-2 text-xs uppercase tracking-[0.16em]">Save Order</button>
        </form>
      )}

      <div className="flex flex-wrap gap-3 text-xs">
        <input
          type="text"
          placeholder="Search ref, name, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-ivory border border-sand px-3.5 py-2 text-sm"
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-ivory border border-sand px-3 py-2">
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto border border-sand">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory-dark border-b border-sand text-xs uppercase tracking-[0.14em] text-earth">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total / Balance</th>
              <th className="p-3">Est. Ready</th>
              <th className="p-3">Status</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/50">
            {orders.map((o) => (
              <>
                <tr key={o.id}>
                  <td className="p-3 font-medium whitespace-nowrap">{o.order_reference}</td>
                  <td className="p-3">
                    <div>{o.customer_name}</div>
                    <div className="text-xs text-charcoal-soft">{o.customer_phone} · {o.town}</div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <div>{formatKSh(o.total_amount)}</div>
                    <div className="text-xs text-earth">
                      Bal: {formatKSh(o.outstanding_balance)} ·{' '}
                      <span className="uppercase font-medium">
                        {o.payment_status_display || 'Unpaid'}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    <input
                      type="date"
                      value={o.production_estimated_completion || ''}
                      onChange={(e) => updateEstDate(o.id, e.target.value)}
                      className="bg-ivory border border-sand px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="p-3">
                    <select
                      value={o.status}
                      onChange={(e) => updateStatus(o.id, e.target.value)}
                      className="bg-ivory border border-sand px-2 py-1 text-xs"
                    >
                      {ORDER_STATUSES.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(o)}
                      className="text-xs underline text-earth whitespace-nowrap"
                    >
                      {expandedId === o.id ? 'Close' : 'Delivery & Issues'}
                    </button>
                  </td>
                </tr>
                {expandedId === o.id && (
                  <tr key={`${o.id}-details`} className="bg-ivory-dark/40">
                    <td colSpan={6} className="p-5">
                      <div className="space-y-6 text-xs">
                        <div className="border-b border-sand/60 pb-5 space-y-3">
                          <p className="uppercase tracking-[0.14em] text-earth font-medium">Negotiate / Override Order Prices</p>
                          <div className="space-y-2">
                            {(o.items || []).map((it) => (
                              <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 bg-ivory border border-sand/60 px-3 py-2">
                                <span>
                                  {it.product_name}{it.size_label ? ` (${it.size_label})` : ''} &times; {it.quantity}
                                  {it.tier_applied && <span className="text-charcoal-soft ml-1.5">[{it.tier_applied}]</span>}
                                </span>
                                <label className="flex items-center gap-2">
                                  <span className="text-charcoal-soft">Unit KSh</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={priceEdits[it.id] ?? ''}
                                    onChange={(e) => setPriceEdits({ ...priceEdits, [it.id]: e.target.value })}
                                    className="w-28 bg-ivory border border-sand px-2 py-1"
                                  />
                                </label>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="flex items-center gap-2">
                              <span className="text-charcoal-soft">Delivery Fee (KSh)</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={priceDeliveryFee}
                                onChange={(e) => setPriceDeliveryFee(e.target.value)}
                                className="w-28 bg-ivory border border-sand px-2 py-1"
                              />
                            </label>
                            <input
                              placeholder="Optional note (e.g. wholesale discount)"
                              value={priceNote}
                              onChange={(e) => setPriceNote(e.target.value)}
                              className="flex-1 min-w-[200px] bg-ivory border border-sand px-2 py-1"
                            />
                            <button
                              type="button"
                              onClick={() => savePricing(o)}
                              className="bg-charcoal text-ivory px-4 py-1.5 uppercase tracking-[0.14em] hover:bg-earth"
                            >
                              Save Final Prices
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <p className="uppercase tracking-[0.14em] text-earth font-medium">Delivery Record</p>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={deliveryForm.status}
                              onChange={(e) => setDeliveryForm({ ...deliveryForm, status: e.target.value })}
                              className="bg-ivory border border-sand px-2 py-1.5"
                            >
                              <option value="pending">Pending</option>
                              <option value="arranged">Arranged</option>
                              <option value="out_for_delivery">Out for Delivery</option>
                              <option value="delivered">Delivered</option>
                            </select>
                            <input
                              type="date"
                              value={deliveryForm.expected_date}
                              onChange={(e) => setDeliveryForm({ ...deliveryForm, expected_date: e.target.value })}
                              className="bg-ivory border border-sand px-2 py-1.5"
                            />
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Delivery Fee (KSh)"
                              value={deliveryForm.charge}
                              onChange={(e) => setDeliveryForm({ ...deliveryForm, charge: e.target.value })}
                              className="bg-ivory border border-sand px-2 py-1.5"
                            />
                            <input
                              placeholder="Agreed arrangement"
                              value={deliveryForm.agreed_arrangement}
                              onChange={(e) => setDeliveryForm({ ...deliveryForm, agreed_arrangement: e.target.value })}
                              className="bg-ivory border border-sand px-2 py-1.5"
                            />
                          </div>
                          <textarea
                            rows={2}
                            placeholder="Delivery notes..."
                            value={deliveryForm.notes}
                            onChange={(e) => setDeliveryForm({ ...deliveryForm, notes: e.target.value })}
                            className="w-full bg-ivory border border-sand px-2 py-1.5"
                          />
                          <button
                            type="button"
                            onClick={() => saveDelivery(o.id)}
                            className="bg-charcoal text-ivory px-4 py-1.5 uppercase tracking-[0.14em] hover:bg-earth"
                          >
                            Save Delivery
                          </button>
                        </div>

                        <div className="space-y-3">
                          <p className="uppercase tracking-[0.14em] text-earth font-medium">
                            Complaints / Returns / Refunds ({(o.complaints || []).length})
                          </p>
                          {(o.complaints || []).length > 0 && (
                            <ul className="space-y-1.5 border border-sand/60 bg-ivory p-2.5">
                              {o.complaints.map((c) => (
                                <li key={c.id} className="border-b border-sand/40 last:border-0 pb-1.5 last:pb-0">
                                  <div className="font-medium">{c.reason} · <span className="uppercase text-earth">{c.refund_status}</span> {Number(c.refund_amount) > 0 && `(${formatKSh(c.refund_amount)})`}</div>
                                  {c.details && <div className="text-charcoal-soft">{c.details}</div>}
                                  {c.resolution && <div className="text-charcoal-soft">Resolution: {c.resolution}</div>}
                                </li>
                              ))}
                            </ul>
                          )}
                          <form onSubmit={(e) => submitComplaint(e, o.id)} className="space-y-2">
                            <input
                              required
                              placeholder="Reason (e.g. Damaged bead, wrong size) *"
                              value={complaintForm.reason}
                              onChange={(e) => setComplaintForm({ ...complaintForm, reason: e.target.value })}
                              className="w-full bg-ivory border border-sand px-2 py-1.5"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={complaintForm.refund_status}
                                onChange={(e) => setComplaintForm({ ...complaintForm, refund_status: e.target.value })}
                                className="bg-ivory border border-sand px-2 py-1.5"
                              >
                                <option value="none">No Refund</option>
                                <option value="pending">Pending Review</option>
                                <option value="approved">Approved</option>
                                <option value="refunded">Refunded</option>
                                <option value="declined">Declined</option>
                              </select>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Refund Amount (KSh)"
                                value={complaintForm.refund_amount}
                                onChange={(e) => setComplaintForm({ ...complaintForm, refund_amount: e.target.value })}
                                className="bg-ivory border border-sand px-2 py-1.5"
                              />
                            </div>
                            <input
                              placeholder="Details / quality inspection notes"
                              value={complaintForm.details}
                              onChange={(e) => setComplaintForm({ ...complaintForm, details: e.target.value })}
                              className="w-full bg-ivory border border-sand px-2 py-1.5"
                            />
                            <input
                              placeholder="Resolution"
                              value={complaintForm.resolution}
                              onChange={(e) => setComplaintForm({ ...complaintForm, resolution: e.target.value })}
                              className="w-full bg-ivory border border-sand px-2 py-1.5"
                            />
                            <button
                              type="submit"
                              className="bg-earth text-ivory px-4 py-1.5 uppercase tracking-[0.14em]"
                            >
                              Log Issue
                            </button>
                          </form>
                        </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-charcoal-soft">No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ProductsTab() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', category_id: '', base_price: '', design_pattern: '', description: '' })
  const [editingProduct, setEditingProduct] = useState(null)
  const [sizePrices, setSizePrices] = useState([])
  const [sizePricesLoading, setSizePricesLoading] = useState(false)
  const [sizePricesSaving, setSizePricesSaving] = useState(false)
  const [sizePricesError, setSizePricesError] = useState('')

  const load = useCallback(() => {
    apiClient.get('/admin/products/').then((r) => setProducts(r.data?.results || r.data || [])).catch(() => {})
    apiClient.get('/admin/categories/').then((r) => setCategories(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  const createProduct = async (e) => {
    e.preventDefault()
    await apiClient.post('/admin/products/', { ...form, is_published: true, is_demo: false })
    setForm({ name: '', category_id: '', base_price: '', design_pattern: '', description: '' })
    setShowAdd(false)
    setEditingProduct(null)
    setSizePrices([])
    load()
  }

  const togglePublish = async (p) => {
    await apiClient.patch(`/admin/products/${p.id}/`, { is_published: !p.is_published })
    load()
  }

  const loadSizePrices = useCallback(async (productId) => {
    setSizePricesLoading(true)
    setSizePricesError('')
    try {
      const prodRes = await apiClient.get(`/admin/products/${productId}/`)
      const product = prodRes.data
      const existingPrices = product.size_prices || []
      const merged = (product.available_sizes || []).map((size) => {
        const existing = existingPrices.find((sp) => String(sp.size) === String(size.id))
        return { size: size.id, price: existing?.price ?? '', size_label: size.label }
      })
      setSizePrices(merged)
    } catch (error) {
      setSizePrices([])
      setSizePricesError(error.response?.data?.detail || 'Could not load size prices. Please try again.')
    } finally {
      setSizePricesLoading(false)
    }
  }, [])

  const saveSizePrices = useCallback(async (productId) => {
    setSizePricesSaving(true)
    setSizePricesError('')
    try {
      const pricesToSave = sizePrices
        .filter((sp) => String(sp.price).trim() !== '')
        .map(({ size, price }) => ({ size, price }))
      await apiClient.post(`/admin/products/${productId}/size-prices/`, { size_prices: pricesToSave })
      setEditingProduct(null)
      setSizePrices([])
      load()
    } catch (error) {
      setSizePricesError(error.response?.data?.detail || 'Could not save size prices. Please try again.')
    } finally {
      setSizePricesSaving(false)
    }
  }, [load, sizePrices])

  const uploadImage = async (productId, file) => {
    if (!file) return
    const fd = new FormData()
    fd.append('image', file)
    fd.append('is_primary', 'true')
    await apiClient.post(`/admin/products/${productId}/images/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-earth">Catalogue</p>
          <h1 className="font-serif text-4xl text-charcoal mt-1">Products</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 bg-charcoal text-ivory px-5 py-2.5 text-xs uppercase tracking-[0.16em]"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {showAdd && (
        <form onSubmit={createProduct} className="border border-sand bg-ivory-dark/50 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <input required placeholder="Product Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="bg-ivory border border-sand px-3 py-2">
            <option value="">Select Category *</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input required type="number" step="0.01" placeholder="Base Price (KSh) *" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <input placeholder="Design / Pattern" value={form.design_pattern} onChange={(e) => setForm({ ...form, design_pattern: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-ivory border border-sand px-3 py-2 sm:col-span-2" rows={2} />
          <button type="submit" className="bg-earth text-ivory px-5 py-2 text-xs uppercase tracking-[0.16em] w-fit">Create Product</button>
        </form>
      )}

      {editingProduct && (
        <div className="border border-sand bg-ivory-dark/50 p-6 space-y-4 md:p-8">
          <h2 className="font-serif text-2xl text-charcoal">Size Prices for {editingProduct ? products.find((p) => p.id === editingProduct)?.name : ''}</h2>
          <p className="text-sm text-taupe">Set custom prices for each size. Leave price blank to use the product's base price.</p>
          <div className="space-y-3">
            {sizePricesLoading && <p className="text-sm text-taupe">Loading sizes...</p>}
            {!sizePricesLoading && sizePrices.length === 0 && !sizePricesError && (
              <p className="text-sm text-taupe">No sizes are assigned to this product or its category.</p>
            )}
            {sizePrices.map((sp) => (
              <div key={sp.size} className="flex flex-wrap items-center gap-3 bg-ivory border border-sand/60 px-4 py-3">
                <span className="text-xs font-medium text-charcoal w-32">{sp.size_label}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={sp.price ?? ''}
                  onChange={(e) => {
                    const updated = sizePrices.map((s) => (s.size === sp.size ? { ...s, price: e.target.value } : s))
                    setSizePrices(updated)
                  }}
                  className="w-24 bg-ivory border border-sand px-2 py-1 text-sm"
                />
                <span className="text-xs text-charcoal-soft">KSh</span>
              </div>
            ))}
          </div>
          {sizePricesError && <p role="alert" className="text-sm text-red-700">{sizePricesError}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => saveSizePrices(editingProduct)}
              disabled={sizePricesLoading || sizePricesSaving || Boolean(sizePricesError)}
              className="bg-charcoal text-ivory px-4 py-2 text-xs uppercase tracking-[0.16em] hover:bg-earth"
            >
              {sizePricesSaving ? 'Saving...' : 'Save Size Prices'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null)
                setSizePrices([])
                setSizePricesError('')
              }}
              className="border border-sand px-4 py-2 text-xs uppercase tracking-[0.16em] text-charcoal hover:bg-ivory"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto border border-sand">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory-dark border-b border-sand text-xs uppercase tracking-[0.14em] text-earth">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Base Price</th>
              <th className="p-3">Photo</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
              <th className="p-3">Size Prices</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/50">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{p.category_name}</td>
                <td className="p-3">{formatKSh(p.base_price)}</td>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {p.primary_image && (
                      <img src={p.primary_image} alt={p.name} className="w-10 h-10 object-cover border border-sand" />
                    )}
                    <label className="text-xs text-earth underline cursor-pointer whitespace-nowrap">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => uploadImage(p.id, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </td>
                <td className="p-3 text-xs">{p.is_published ? 'Published' : 'Hidden'}</td>
                <td className="p-3">
                  <button type="button" onClick={() => togglePublish(p)} className="text-xs text-earth underline">
                    {p.is_published ? 'Unpublish' : 'Publish'}
                  </button>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(p.id)
                      setSizePrices([])
                      loadSizePrices(p.id)
                    }}
                    className="text-xs text-earth underline cursor-pointer"
                  >
                    Size Prices
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CatalogMetaTab() {
  const [categories, setCategories] = useState([])
  const [collections, setCollections] = useState([])
  const [sizes, setSizes] = useState([])
  const [newSize, setNewSize] = useState('')
  const [newCol, setNewCol] = useState('')

  const load = useCallback(() => {
    apiClient.get('/admin/categories/').then((r) => setCategories(r.data || [])).catch(() => {})
    apiClient.get('/admin/collections/').then((r) => setCollections(r.data || [])).catch(() => {})
    apiClient.get('/admin/sizes/').then((r) => setSizes(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  const addSize = async (e) => {
    e.preventDefault()
    if (!newSize.trim()) return
    await apiClient.post('/admin/sizes/', { label: newSize.trim() })
    setNewSize('')
    load()
  }

  const addCollection = async (e) => {
    e.preventDefault()
    if (!newCol.trim()) return
    await apiClient.post('/admin/collections/', { name: newCol.trim(), is_featured: true })
    setNewCol('')
    load()
  }

  return (
    <div className="space-y-10">
      <h1 className="font-serif text-4xl text-charcoal">Categories, Collections &amp; Sizes</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="border border-sand p-6 space-y-3">
          <h2 className="font-serif text-2xl">Categories</h2>
          <ul className="divide-y divide-sand/50 text-sm">
            {categories.map((c) => <li key={c.id} className="py-2">{c.name} <span className="text-xs text-earth">({c.products_count})</span></li>)}
          </ul>
        </div>

        <div className="border border-sand p-6 space-y-4">
          <h2 className="font-serif text-2xl">Collections</h2>
          <form onSubmit={addCollection} className="flex gap-2">
            <input placeholder="New collection..." value={newCol} onChange={(e) => setNewCol(e.target.value)} className="flex-1 bg-ivory border border-sand px-3 py-1.5 text-sm" />
            <button type="submit" className="bg-charcoal text-ivory px-3 py-1.5 text-xs uppercase">Add</button>
          </form>
          <ul className="divide-y divide-sand/50 text-sm">
            {collections.map((c) => <li key={c.id} className="py-2">{c.name}</li>)}
          </ul>
        </div>

        <div className="border border-sand p-6 space-y-4">
          <h2 className="font-serif text-2xl">Size Options</h2>
          <form onSubmit={addSize} className="flex gap-2">
            <input placeholder="e.g. 24 inches" value={newSize} onChange={(e) => setNewSize(e.target.value)} className="flex-1 bg-ivory border border-sand px-3 py-1.5 text-sm" />
            <button type="submit" className="bg-charcoal text-ivory px-3 py-1.5 text-xs uppercase">Add</button>
          </form>
          <ul className="divide-y divide-sand/50 text-sm">
            {sizes.map((s) => <li key={s.id} className="py-2">{s.label}</li>)}
          </ul>
        </div>
      </div>
    </div>
  )
}

function PaymentsTab() {
  const [payments, setPayments] = useState([])
  const [orders, setOrders] = useState([])
  const [form, setForm] = useState({ order: '', amount: '', method: 'mpesa', transaction_reference: '', status: 'confirmed' })

  const load = useCallback(() => {
    apiClient.get('/admin/payments/').then((r) => setPayments(r.data?.results || r.data || [])).catch(() => {})
    apiClient.get('/admin/orders/').then((r) => setOrders(r.data?.results || r.data || [])).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  const recordPayment = async (e) => {
    e.preventDefault()
    await apiClient.post('/admin/payments/', {
      ...form,
      transaction_reference: form.transaction_reference.trim() || null,
    })
    setForm({ order: '', amount: '', method: 'mpesa', transaction_reference: '', status: 'confirmed' })
    load()
  }

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-4xl text-charcoal">Payments</h1>

      <form onSubmit={recordPayment} className="border border-sand bg-ivory-dark/50 p-6 grid grid-cols-1 sm:grid-cols-5 gap-3 text-sm">
        <select required value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} className="bg-ivory border border-sand px-3 py-2">
          <option value="">Select Order *</option>
          {orders.map((o) => <option key={o.id} value={o.id}>{o.order_reference} — {o.customer_name}</option>)}
        </select>
        <input required type="number" step="0.01" placeholder="Amount (KSh) *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
        <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="bg-ivory border border-sand px-3 py-2">
          <option value="mpesa">M-Pesa</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank Transfer</option>
          <option value="other">Other</option>
        </select>
        <input placeholder="Ref (e.g. M-Pesa code)" value={form.transaction_reference} onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })} className="bg-ivory border border-sand px-3 py-2" />
        <button type="submit" className="bg-earth text-ivory px-4 py-2 text-xs uppercase tracking-[0.16em]">Record Payment</button>
      </form>

      <div className="overflow-x-auto border border-sand">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory-dark border-b border-sand text-xs uppercase tracking-[0.14em] text-earth">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Method</th>
              <th className="p-3">Reference</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/50">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.order_reference}</td>
                <td className="p-3">{formatKSh(p.amount)}</td>
                <td className="p-3 uppercase text-xs">{p.method}</td>
                <td className="p-3">{p.transaction_reference || '—'}</td>
                <td className="p-3 capitalize text-xs">{p.status}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-charcoal-soft">No payments recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function DeliveryTab() {
  const [zones, setZones] = useState([])
  const [form, setForm] = useState({ name: '', county: 'Nakuru', charge: '', notes: '' })

  const load = useCallback(() => {
    apiClient.get('/admin/delivery-zones/').then((r) => setZones(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  const addZone = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    await apiClient.post('/admin/delivery-zones/', {
      name: form.name.trim(),
      county: form.county.trim() || 'Nakuru',
      charge: form.charge || 0,
      notes: form.notes.trim(),
      is_active: true,
    })
    setForm({ name: '', county: 'Nakuru', charge: '', notes: '' })
    load()
  }

  const updateCharge = async (id, charge) => {
    await apiClient.patch(`/admin/delivery-zones/${id}/`, { charge })
    load()
  }

  const toggleActive = async (z) => {
    await apiClient.patch(`/admin/delivery-zones/${z.id}/`, { is_active: !z.is_active })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-earth">Logistics</p>
        <h1 className="font-serif text-4xl text-charcoal mt-1">Delivery Zones</h1>
      </div>

      <form onSubmit={addZone} className="border border-sand bg-ivory-dark/40 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
        <input
          required
          placeholder="Zone Name (e.g. Milimani) *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="bg-ivory border border-sand px-3 py-2"
        />
        <input
          placeholder="County"
          value={form.county}
          onChange={(e) => setForm({ ...form, county: e.target.value })}
          className="bg-ivory border border-sand px-3 py-2"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Charge (KSh)"
          value={form.charge}
          onChange={(e) => setForm({ ...form, charge: e.target.value })}
          className="bg-ivory border border-sand px-3 py-2"
        />
        <button type="submit" className="bg-charcoal text-ivory px-4 py-2 text-xs uppercase tracking-[0.16em] hover:bg-earth">
          Add Zone
        </button>
      </form>

      <div className="overflow-x-auto border border-sand">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory-dark border-b border-sand text-xs uppercase tracking-[0.14em] text-earth">
            <tr>
              <th className="p-3">Zone</th>
              <th className="p-3">County</th>
              <th className="p-3">Charge (KSh)</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/50">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="p-3 font-medium">
                  <div>{z.name}</div>
                  {z.notes && <div className="text-xs text-charcoal-soft">{z.notes}</div>}
                </td>
                <td className="p-3">{z.county}</td>
                <td className="p-3">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={z.charge}
                    onBlur={(e) => {
                      if (String(e.target.value) !== String(z.charge)) {
                        updateCharge(z.id, e.target.value)
                      }
                    }}
                    className="w-28 bg-ivory border border-sand px-2 py-1 text-xs"
                  />
                </td>
                <td className="p-3 text-xs">{z.is_active ? 'Active' : 'Inactive'}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(z)}
                    className="text-xs underline text-earth"
                  >
                    {z.is_active ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
            {zones.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-charcoal-soft">No delivery zones configured yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CustomersTab() {
  const [customers, setCustomers] = useState([])

  useEffect(() => {
    apiClient.get('/admin/customers/').then((r) => setCustomers(r.data || [])).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl text-charcoal">Registered Customers</h1>
      <div className="overflow-x-auto border border-sand">
        <table className="w-full text-sm text-left">
          <thead className="bg-ivory-dark border-b border-sand text-xs uppercase tracking-[0.14em] text-earth">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Email</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Total Purchases</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/50">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3">{c.phone || '—'}</td>
                <td className="p-3">{c.email || '—'}</td>
                <td className="p-3">{c.orders_count}</td>
                <td className="p-3">{formatKSh(c.total_purchases)}</td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-charcoal-soft">No registered customers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SettingsTab({ onSaved }) {
  const [form, setForm] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [savedMsg, setSavedMsg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiClient.get('/admin/settings/').then((r) => setForm(r.data)).catch(() => {})
  }, [])

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  const save = async (e) => {
    e.preventDefault()
    setSavedMsg('')
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('business_name', form.business_name)
      payload.append('tagline', form.tagline)
      payload.append('whatsapp_number', form.whatsapp_number)
      payload.append('contact_email', form.contact_email)
      payload.append('contact_phone', form.contact_phone)
      payload.append('physical_address', form.physical_address)
      payload.append('default_payment_note', form.default_payment_note)
      payload.append('returns_policy_summary', form.returns_policy_summary || '')
      if (logoFile) {
        payload.append('logo', logoFile)
      }
      const res = await apiClient.patch('/admin/settings/', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setForm(res.data)
      setLogoFile(null)
      setLogoPreview(null)
      setSavedMsg('Settings saved.')
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <p className="text-sm text-earth">Loading settings...</p>

  const currentLogo = logoPreview || form.logo

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-serif text-4xl text-charcoal">Store Settings</h1>
      <form onSubmit={save} className="border border-sand bg-ivory-dark/40 p-7 space-y-4 text-sm">
        <div className="space-y-2 pb-2 border-b border-sand/60">
          <p className="text-xs uppercase tracking-[0.14em] text-earth">Brand Logo</p>
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 border border-sand bg-ivory flex items-center justify-center overflow-hidden shrink-0">
              {currentLogo ? (
                <img src={currentLogo} alt="Store logo preview" className="w-full h-full object-contain p-1" />
              ) : (
                <span className="text-[10px] uppercase tracking-[0.14em] text-charcoal-soft text-center px-1">
                  No logo
                </span>
              )}
            </div>
            <label className="cursor-pointer bg-ivory border border-sand px-4 py-2 text-xs uppercase tracking-[0.14em] text-charcoal hover:border-earth">
              Choose Logo Image
              <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
            </label>
            {logoFile && (
              <span className="text-xs text-charcoal-soft truncate max-w-[180px]">{logoFile.name}</span>
            )}
          </div>
        </div>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Business Name
          <input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Tagline
          <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          WhatsApp Number (digits only, e.g. 2547XXXXXXXX)
          <input value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
            Contact Phone
            <input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
          </label>
          <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
            Contact Email
            <input value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
          </label>
        </div>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Location / Address
          <input value={form.physical_address} onChange={(e) => setForm({ ...form, physical_address: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Payment Arrangement Note
          <textarea rows={2} value={form.default_payment_note} onChange={(e) => setForm({ ...form, default_payment_note: e.target.value })} className="w-full bg-ivory border border-sand px-3 py-2 text-charcoal normal-case tracking-normal" />
        </label>
        <p className="text-xs text-charcoal-soft">
          M-Pesa STK Push status: <strong>{form.mpesa_enabled ? 'Enabled' : 'Disabled (configure Daraja env vars to enable)'}</strong>
        </p>
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" disabled={saving} className="bg-charcoal text-ivory px-6 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-earth disabled:opacity-60">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {savedMsg && <span className="text-xs text-earth">{savedMsg}</span>}
        </div>
      </form>
    </div>
  )
}
