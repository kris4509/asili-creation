import { useStoreSettings } from '../context/StoreSettingsContext'
import WhatsAppLink from '../components/WhatsAppLink'

export default function ContactPage() {
  const { settings } = useStoreSettings()

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-16">
      <div className="text-center space-y-3 border-b border-hairline pb-10">
        <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">Get in Touch</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-[-0.02em]">
          Contact &amp; Policies
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="space-y-5">
          <h2 className="font-serif text-3xl text-charcoal tracking-[-0.015em]">Direct Enquiries</h2>
          <p className="text-sm text-taupe leading-[1.7] max-w-[46ch]">
            For custom colours, unusual sizes, event orders, or delivery arrangements outside
            Nakuru, please contact us directly.
          </p>
          <div className="space-y-2.5 text-sm text-charcoal border-l-2 border-bronze pl-5 py-1">
            <p><span className="text-bronze font-medium">Location:</span> {settings?.physical_address || 'Nakuru, Kenya'}</p>
            {settings?.contact_phone && <p><span className="text-bronze font-medium">Phone:</span> <span className="tabular-nums">{settings.contact_phone}</span></p>}
            {settings?.contact_email && <p><span className="text-bronze font-medium">Email:</span> {settings.contact_email}</p>}
          </div>
          <div className="pt-2">
            <WhatsAppLink label="Chat on WhatsApp" />
          </div>
        </div>

        <div className="space-y-5 border border-hairline bg-ivory p-8 sm:p-9">
          <h2 className="font-serif text-2xl text-charcoal">Payment &amp; Returns Summary</h2>
          <p className="text-sm text-taupe leading-[1.7]">
            {settings?.default_payment_note}
          </p>
          <p className="text-sm text-taupe leading-[1.7]">
            {settings?.returns_policy_summary}
          </p>
          <p className="text-xs text-bronze leading-relaxed border-t border-hairline pt-4">
            Final consumer policy wording should be reviewed for compliance with Kenyan consumer
            protection requirements prior to public launch.
          </p>
        </div>
      </div>
    </div>
  )
}
