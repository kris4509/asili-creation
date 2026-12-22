import { Link } from 'react-router-dom'
import { Instagram, Facebook } from 'lucide-react'
import { useStoreSettings } from '../context/StoreSettingsContext'
import BrandLogo from './BrandLogo'
import WhatsAppLink from './WhatsAppLink'

export default function Footer() {
  const { settings } = useStoreSettings()
  const name = settings?.business_name || 'Asili Creations'

  return (
    <footer className="bg-espresso text-sand-text mt-24 border-t border-gold-hairline">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-5 space-y-5">
          <BrandLogo tone="dark" />
          <p className="text-sm text-sand-text/85 leading-[1.7] max-w-sm pt-1">
            Handcrafted Kenyan beadwork and home décor created with care in Nakuru.
            Made to order for warm, enduring interiors.
          </p>
          <div className="flex items-center gap-3 pt-1">
            {settings?.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-[2px] border border-gold-hairline flex items-center justify-center text-sand-text hover:border-gold hover:text-gold transition-editorial"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.6} />
              </a>
            )}
            {settings?.facebook_url && (
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-[2px] border border-gold-hairline flex items-center justify-center text-sand-text hover:border-gold hover:text-gold transition-editorial"
              >
                <Facebook className="w-4 h-4" strokeWidth={1.6} />
              </a>
            )}
          </div>
        </div>

        <div className="md:col-span-3 space-y-4">
          <h4 className="font-sans text-[11px] uppercase tracking-[0.2em] text-gold font-medium">
            Explore
          </h4>
          <ul className="space-y-3 text-sm text-sand-text/85">
            <li><Link to="/shop" className="hover:text-gold transition-editorial">Shop All Pieces</Link></li>
            <li><Link to="/shop?category=table-mats" className="hover:text-gold transition-editorial">Table Mats</Link></li>
            <li><Link to="/shop?category=beaded-decorative-frames" className="hover:text-gold transition-editorial">Beaded Decorative Frames</Link></li>
            <li><Link to="/about" className="hover:text-gold transition-editorial">Our Craft</Link></li>
            <li><Link to="/track-order" className="hover:text-gold transition-editorial">Track Your Order</Link></li>
            <li><Link to="/contact" className="hover:text-gold transition-editorial">Contact &amp; Policies</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-4">
          <h4 className="font-sans text-[11px] uppercase tracking-[0.2em] text-gold font-medium">
            Enquiries
          </h4>
          <p className="text-sm text-sand-text/85 leading-[1.7]">
            {settings?.physical_address || 'Nakuru, Kenya'}
            {settings?.contact_email && <span className="block mt-1">{settings.contact_email}</span>}
            {settings?.contact_phone && <span className="block mt-1">{settings.contact_phone}</span>}
          </p>
          <div className="pt-1">
            <WhatsAppLink variant="gold" label="WhatsApp Enquiry" />
          </div>
        </div>
      </div>

      <div className="border-t border-gold-hairline">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sand-text/75">
          <p>&copy; {new Date().getFullYear()} {name}. All rights reserved.</p>
          <p className="text-gold tracking-[0.12em] uppercase text-[10px]">Handcrafted in Nakuru, Kenya</p>
        </div>
      </div>
    </footer>
  )
}
