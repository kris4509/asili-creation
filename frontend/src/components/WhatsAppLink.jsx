import { MessageCircle } from 'lucide-react'
import { useStoreSettings } from '../context/StoreSettingsContext'
import { buildWhatsAppUrl } from '../utils/format'

export default function WhatsAppLink({
  message = 'Hello Asili Creations, I would like to enquire about your handmade beaded décor.',
  label = 'Chat on WhatsApp',
  className = '',
  variant = 'outline',
}) {
  const { settings } = useStoreSettings()
  const url = buildWhatsAppUrl(settings?.whatsapp_number, message)

  const baseStyles =
    variant === 'solid'
      ? 'bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink border border-espresso hover:border-gold'
      : variant === 'gold'
      ? 'bg-gold text-espresso-ink hover:bg-gold-hover border border-gold hover:border-gold-hover font-medium'
      : variant === 'light'
      ? 'border border-gold-hairline text-ivory hover:border-gold hover:text-gold'
      : 'bg-ivory border border-charcoal/30 text-charcoal hover:border-bronze hover:text-bronze'

  if (!url) {
    return (
      <span
        title="WhatsApp number can be configured in Admin Settings"
        className={`inline-flex items-center gap-2 px-5 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] border transition-editorial cursor-not-allowed ${
          variant === 'light'
            ? 'border-gold-hairline text-sand-text/80'
            : variant === 'gold'
            ? 'bg-gold/90 border-gold text-espresso-ink'
            : 'border-hairline bg-linen text-taupe'
        } ${className}`}
      >
        <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
        WhatsApp Soon
      </span>
    )
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 px-5 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial ${baseStyles} ${className}`}
    >
      <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
      {label}
    </a>
  )
}
