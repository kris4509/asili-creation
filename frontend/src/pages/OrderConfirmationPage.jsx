import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import WhatsAppLink from '../components/WhatsAppLink'
import { formatKSh } from '../utils/format'
import { saveOrderReference } from '../utils/orderReferences'

export default function OrderConfirmationPage() {
  const { orderReference } = useParams()
  const { state } = useLocation()
  const order = state?.order
  const [referenceSaved, setReferenceSaved] = useState(false)
  const [referenceError, setReferenceError] = useState('')
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    const result = saveOrderReference(orderReference)
    setReferenceSaved(result.saved)
    setReferenceError(result.error)
  }, [orderReference])

  const copyText = async (text, successMessage) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopyMessage(successMessage)
    } catch {
      setCopyMessage('Copy was unavailable. Please select and copy the text manually.')
    }
  }

  const trackingLink = `${window.location.origin}/track-order?ref=${encodeURIComponent(orderReference)}`

  const itemsSummary = order?.items?.length
    ? order.items
        .map((i) => `${i.product_name}${i.size_label ? ` (${i.size_label})` : ''} x${i.quantity}`)
        .join(', ')
    : ''
  const waMsg = `Hello Asili Creations, I have submitted order request ${orderReference}${
    itemsSummary ? ` for: ${itemsSummary}` : ''
  }${order ? ` (Est. Total: ${formatKSh(order.total_amount)})` : ''}. Please confirm final pricing, production timing, and payment arrangements.`

  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center space-y-6">
      <CheckCircle2 className="w-12 h-12 text-earth mx-auto" strokeWidth={1.4} />
      <p className="text-xs uppercase tracking-[0.26em] text-earth">Order Request Received</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">Thank You — Request Sent</h1>
      <p className="text-charcoal-soft leading-relaxed">
        Your reference is{' '}
        <span className="font-medium text-charcoal tracking-wide">{orderReference}</span>.
        Because our pieces are handmade to order, please tap below to confirm final pricing, production time, and payment on WhatsApp.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => copyText(orderReference, 'Order reference copied.')}
          className="border border-charcoal/30 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-charcoal hover:border-bronze hover:text-bronze"
        >
          Copy Reference
        </button>
        <button
          type="button"
          onClick={() => copyText(trackingLink, 'Tracking link copied.')}
          className="border border-charcoal/30 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-charcoal hover:border-bronze hover:text-bronze"
        >
          Copy Tracking Link
        </button>
      </div>
      {copyMessage && <p role="status" className="text-sm text-earth">{copyMessage}</p>}
      {referenceSaved
        ? <p className="text-xs text-charcoal-soft">We saved this reference in this browser so you can find it on the tracking page later.</p>
        : referenceError && <p role="status" className="text-xs text-earth">{referenceError} Please copy or save it somewhere safe.</p>}
      {order?.email_notification && (
        <p role="status" className={`text-sm ${order.email_notification.sent ? 'text-earth' : 'text-charcoal-soft'}`}>
          {order.email_notification.detail}
        </p>
      )}

      {order && (
        <div className="border border-hairline bg-ivory p-6 text-left text-sm space-y-2.5 max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-taupe">Fulfilment Status</span>
            <span className="font-medium text-charcoal">{order.status_display}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-taupe">Payment Status</span>
            <span className="font-medium text-bronze">{order.payment_status_display || 'Unpaid'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-taupe">Estimated Total</span>
            <span className="tabular-nums font-medium text-charcoal">{formatKSh(order.total_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-taupe">Balance</span>
            <span className="tabular-nums font-medium text-charcoal">{formatKSh(order.outstanding_balance)}</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <WhatsAppLink message={waMsg} label="Confirm Order on WhatsApp" variant="gold" />
        <Link
          to={`/track-order?ref=${encodeURIComponent(orderReference)}`}
          className="border border-charcoal/30 px-6 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] text-charcoal hover:border-bronze hover:text-bronze transition-editorial font-medium"
        >
          Track Order
        </Link>
      </div>
    </div>
  )
}
