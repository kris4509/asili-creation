import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import apiClient from '../api/client'
import ProductCard from '../components/ProductCard'
import WhatsAppLink from '../components/WhatsAppLink'

export default function HomePage() {
  const [categories, setCategories] = useState([])
  const [collections, setCollections] = useState([])
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)
  const [slideIndex, setSlideIndex] = useState(0)

  const heroSlides = featured.filter((p) => p.primary_image)

  useEffect(() => {
    if (heroSlides.length <= 1) return
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroSlides.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [heroSlides.length])

  useEffect(() => {
    let active = true
    Promise.all([
      apiClient.get('/catalog/categories/'),
      apiClient.get('/catalog/collections/?featured=true'),
      apiClient.get('/catalog/products/?featured=true'),
    ])
      .then(([catRes, colRes, prodRes]) => {
        if (!active) return
        setCategories(catRes.data || [])
        setCollections(colRes.data || [])
        setFeatured(prodRes.data?.results || prodRes.data || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      {/* Hero Section — Deep Espresso Charcoal with Warm Dimensional Glow */}
      <section className="bg-espresso-hero text-sand-text relative overflow-hidden border-b border-gold-hairline">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 min-h-[min(calc(100vh-5rem),780px)] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-7">
            <p className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-gold font-medium">
              <span className="w-8 h-px bg-gold/80" />
              Handmade in Nakuru, Kenya
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.5rem] font-normal tracking-[-0.02em] leading-[1.08] text-ivory">
              Crafted with Heritage.
              <span className="block italic text-gold mt-1">Designed for Elegance.</span>
            </h1>
            <p className="text-base sm:text-[17px] text-sand-text leading-[1.65] max-w-[48ch]">
              Discover beautifully handcrafted beaded décor that brings African artistry
              and timeless elegance into your home.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-2.5 bg-gold hover:bg-gold-hover text-espresso-ink px-7 py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-semibold transition-editorial"
              >
                Explore Collection
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.8} />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 border border-gold-hairline hover:border-gold text-ivory hover:text-gold px-7 py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
              >
                Our Craft
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center lg:items-end gap-5">
            <div className="relative w-full max-w-[460px] lg:max-w-[500px] aspect-square rounded-full p-3.5 sm:p-4 border border-gold/45 bg-espresso-glow/50 shadow-[0_28px_75px_rgba(0,0,0,0.52)]">
              <div className="w-full h-full rounded-full overflow-hidden ring-1 ring-inset ring-gold/30 bg-espresso-glow relative">
                {heroSlides.length > 0 ? (
                  heroSlides.map((slide, idx) => (
                    <Link
                      key={slide.id}
                      to={`/products/${slide.slug}`}
                      aria-hidden={idx !== slideIndex}
                      tabIndex={idx === slideIndex ? 0 : -1}
                      className={`absolute inset-0 transition-all duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        idx === slideIndex
                          ? 'opacity-100 scale-100 pointer-events-auto'
                          : 'opacity-0 scale-105 pointer-events-none'
                      }`}
                    >
                      <img
                        src={slide.primary_image}
                        alt={slide.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                  ))
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-espresso-glow text-ivory">
                    <span className="font-serif text-4xl text-gold">Asili</span>
                    <span className="text-[11px] uppercase tracking-[0.2em] text-sand-text mt-3">
                      Handcrafted Beadwork
                    </span>
                  </div>
                )}
              </div>
            </div>

            {heroSlides.length > 1 && (
              <div className="w-full max-w-[460px] lg:max-w-[500px] flex flex-col items-center gap-2.5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-sand-text/85 text-center truncate max-w-full">
                  {heroSlides[slideIndex]?.name}
                </p>
                <div className="flex items-center gap-2">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`Show ${slide.name}`}
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        idx === slideIndex ? 'w-6 bg-gold' : 'w-1.5 bg-gold/35 hover:bg-gold/65'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Introduction — Warm Linen */}
      <section className="bg-linen">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-24 text-center space-y-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">
            Asili Creations
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-[-0.02em] leading-[1.12]">
            African Roots. Timeless Elegance.
          </h2>
          <div className="w-12 h-px bg-bronze/60 mx-auto my-2" />
          <p className="text-taupe leading-[1.7] text-base sm:text-[17px] max-w-[56ch] mx-auto">
            Each table mat and decorative frame is patiently beaded to order — balancing
            warm natural textures with refined craftsmanship suited for contemporary Kenyan homes
            and thoughtful gifting.
          </p>
        </div>
      </section>

      {/* Shop by Category — Soft Ivory */}
      <section className="bg-ivory border-y border-hairline py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-end justify-between border-b border-hairline pb-5 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mb-1.5">
                Browse Catalogue
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-charcoal tracking-[-0.015em]">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="nav-link-underline text-[11px] uppercase tracking-[0.18em] text-bronze font-medium pb-1"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group bg-linen border border-hairline hover:border-bronze/50 p-9 sm:p-11 flex flex-col justify-between min-h-[240px] hover:shadow-[0_14px_34px_rgba(29,23,20,0.05)] transition-editorial"
              >
                <div className="space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">
                    {cat.applicable_sizes?.length
                      ? `${cat.applicable_sizes[0].label} — ${cat.applicable_sizes[cat.applicable_sizes.length - 1].label}`
                      : 'Handcrafted'}
                  </p>
                  <h3 className="font-serif text-3xl sm:text-4xl text-charcoal group-hover:text-bronze transition-editorial">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-taupe max-w-md leading-[1.65]">
                    {cat.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-charcoal group-hover:text-bronze font-medium mt-8 transition-editorial">
                  Browse {cat.name}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Selected Products — Warm Linen */}
      <section className="bg-linen py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-end justify-between border-b border-hairline pb-5 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mb-1.5">
                Handcrafted Selection
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-charcoal tracking-[-0.015em]">
                Selected Pieces
              </h2>
            </div>
            <Link
              to="/shop"
              className="nav-link-underline text-[11px] uppercase tracking-[0.18em] text-bronze font-medium pb-1"
            >
              Shop Catalogue
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-3 animate-pulse bg-ivory border border-hairline p-4">
                  <div className="aspect-[4/5] bg-ivory-dark" />
                  <div className="h-3 w-20 bg-ivory-dark" />
                  <div className="h-5 w-44 bg-ivory-dark" />
                </div>
              ))}
            </div>
          ) : featured.length === 0 ? (
            <p className="text-taupe py-8">Products will appear here once published from the admin dashboard.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featured.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Collections — Soft Ivory */}
      {collections.length > 0 && (
        <section className="bg-ivory border-y border-hairline py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mb-1.5">
              Curated Themes
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal tracking-[-0.015em] mb-12">
              Featured Collections
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  to={`/shop?collection=${col.slug}`}
                  className="group bg-linen border border-hairline p-9 hover:border-bronze/50 hover:shadow-[0_12px_30px_rgba(29,23,20,0.05)] transition-editorial flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-px bg-bronze mb-4" />
                    <h3 className="font-serif text-2xl sm:text-3xl text-charcoal group-hover:text-bronze transition-editorial">
                      {col.name}
                    </h3>
                    <p className="text-sm text-taupe leading-[1.65]">{col.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mt-7">
                    View Collection
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Craftsmanship Story — Warm Linen */}
      <section className="bg-linen">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">
              Made to Order
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-[-0.02em] leading-[1.1]">
              Patiently Beaded by Hand
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-5 text-taupe leading-[1.7] max-w-[60ch]">
            <p>
              Every Asili Creations piece begins after you place your order. Because our mats
              and frames are handmade rather than mass-produced, production times depend on design
              complexity, size, and quantity — allowing us to maintain careful quality inspection
              before delivery.
            </p>
            <p>
              Looking for a particular colour palette or bespoke arrangement for your dining table
              or event? We handle custom enquiries directly on WhatsApp.
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="nav-link-underline inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-bronze font-medium pb-1"
              >
                Read Our Story
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Personal Service CTA — Deep Espresso */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-4">
        <div className="bg-espresso-hero text-sand-text px-8 py-16 sm:px-14 text-center space-y-5 border border-gold-hairline rounded-[2px]">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold font-medium">
            Personal Service
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-ivory tracking-[-0.015em]">
            Have a Special Colour or Bulk Order in Mind?
          </h2>
          <p className="text-sm sm:text-base text-sand-text/90 max-w-[54ch] mx-auto leading-[1.65]">
            Speak directly with Asili Creations for custom patterns, event sets,
            or delivery arrangements outside Nakuru.
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
            <WhatsAppLink variant="gold" label="Message Us on WhatsApp" />
            <Link
              to="/contact"
              className="inline-flex items-center border border-gold-hairline hover:border-gold text-ivory hover:text-gold px-6 py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
            >
              Contact Details
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
