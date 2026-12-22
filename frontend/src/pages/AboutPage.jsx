import { Link } from 'react-router-dom'
import WhatsAppLink from '../components/WhatsAppLink'

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-14">
      <div className="text-center space-y-4 border-b border-hairline pb-12">
        <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">Our Story</p>
        <h1 className="font-serif text-4xl sm:text-6xl text-charcoal tracking-[-0.02em] leading-[1.08]">
          African Roots. <span className="italic text-bronze">Timeless Elegance.</span>
        </h1>
        <p className="text-taupe text-base sm:text-lg leading-[1.7] max-w-[56ch] mx-auto">
          Asili Creations is a Kenyan handmade beadwork and home décor brand based in Nakuru,
          celebrating heritage craftsmanship for contemporary living spaces.
        </p>
      </div>

      <div className="space-y-6 text-taupe leading-[1.75] text-base sm:text-[17px] max-w-[64ch] mx-auto">
        <p>
          Every table mat and decorative beaded frame is crafted with patience, attention to
          pattern, and warm natural palettes inspired by East African artistry.
        </p>
        <p>
          Most pieces are made to order so that each customer receives careful workmanship
          tailored to their chosen size and quantity. Whether you are styling a single dining
          table or ordering a coordinated bulk set for an event, you benefit from transparent,
          automatic quantity pricing.
        </p>
        <p>
          Every order is personally managed from confirmation and production through quality
          inspection and local delivery in Nakuru — or individually arranged delivery beyond.
        </p>
      </div>

      <div className="pt-4 flex flex-wrap gap-4 justify-center">
        <Link
          to="/shop"
          className="bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink px-7 py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
        >
          Browse Catalogue
        </Link>
        <WhatsAppLink label="Speak With Us" />
      </div>
    </div>
  )
}
