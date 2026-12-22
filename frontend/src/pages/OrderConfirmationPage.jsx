import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import WhatsAppLink from '../components/WhatsAppLink'
import { formatKSh } from '../utils/format'

export default function OrderConfirmationPage() {
  const { orderReference } = useParams()
  const { state } = useLocation()
  const order = state?.order

  const waMsg = `Hello Asili Creations, I have placed order ${orderReference}. Please confirm production timing and payment arrangements.`

  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center space-y-6">
      <CheckCircle2 className="w-12 h-12 text-earth mx-auto" strokeWidth={1.4} />
      <p className="text-xs uppercase tracking-[0.26em] text-earth">Order Received</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">Thank You for Your Order</h1>
      <p className="text-charcoal-soft leading-relaxed">
        Your order reference is{' '}
        <span className="font-medium text-charcoal tracking-wide">{orderReference}</span>.
        Please keep this reference along with your phone number or email to track progress.
      </p>

      {order && (
        <div className="border border-hairline bg-ivory p-6 text-left text-sm space-y-2.5 max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-taupe">Status</span>
            <span className="font-medium text-charcoal">{order.status_display}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-taupe">Total</span>
            <span className="tabular-nums font-medium text-charcoal">{formatKSh(order.total_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-taupe">Balance</span>
            <span className="tabular-nums font-medium text-charcoal">{formatKSh(order.outstanding_balance)}</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <WhatsAppLink message={waMsg} label="Confirm via WhatsApp" variant="solid" />
        <Link
          to="/track-order"
          className="border border-charcoal/30 px-6 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] text-charcoal hover:border-bronze hover:text-bronze transition-editorial font-medium"
        >
          Track Order
        </Link>
      </div>
    </div>
  )
}
