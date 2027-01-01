import { Link } from 'react-router-dom'
import { useStoreSettings } from '../context/StoreSettingsContext'

export default function BrandLogo({ className = '', tone = 'light' }) {
  const { settings } = useStoreSettings()
  const name = settings?.business_name || 'Asili Creations'
  const isDarkBg = tone === 'dark'

  if (settings?.logo) {
    return (
      <Link to="/" className={`inline-flex items-center gap-3 group ${className}`}>
        <img
          src={settings.logo}
          alt={name}
          className="h-14 w-auto max-w-[72px] shrink-0 object-contain sm:h-16"
        />
        <span
          className={`font-serif text-xl font-medium tracking-[0.02em] hidden sm:inline transition-editorial ${
            isDarkBg ? 'text-ivory group-hover:text-gold' : 'text-charcoal group-hover:text-bronze'
          }`}
        >
          {name}
        </span>
      </Link>
    )
  }

  return (
    <Link to="/" className={`inline-flex flex-col leading-none group ${className}`}>
      <span
        className={`font-serif text-2xl sm:text-[26px] font-medium tracking-[0.02em] transition-editorial ${
          isDarkBg
            ? 'text-ivory group-hover:text-gold'
            : 'text-charcoal group-hover:text-bronze'
        }`}
      >
        {name}
      </span>
      <span
        className={`text-[9px] uppercase tracking-[0.22em] mt-1.5 font-medium ${
          isDarkBg ? 'text-gold' : 'text-bronze'
        }`}
      >
        African Roots · Timeless Elegance
      </span>
    </Link>
  )
}
