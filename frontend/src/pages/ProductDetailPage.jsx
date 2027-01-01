import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Minus, Plus, ShoppingBag } from 'lucide-react'
import apiClient from '../api/client'
import { useCart } from '../context/CartContext'
import ProductCard from '../components/ProductCard'
import WhatsAppLink from '../components/WhatsAppLink'
import { formatKSh } from '../utils/format'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)
  const [selectedSize, setSelectedSize] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [quote, setQuote] = useState(null)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    apiClient
      .get(`/catalog/products/${slug}/`)
      .then((res) => {
        if (!active) return
        const prod = res.data
        setProduct(prod)
        setSelectedImage(prod.primary_image || prod.images?.[0]?.image || null)
        setSelectedSize(prod.available_sizes?.[0] || null)
        setQuantity(1)
        return apiClient.get(`/catalog/products/?category=${prod.category_slug}`)
      })
      .then((relRes) => {
        if (!active || !relRes) return
        const items = (relRes.data?.results || relRes.data || []).filter((p) => p.slug !== slug)
        setRelated(items.slice(0, 4))
      })
      .catch(() => {
        if (active) setError('Product could not be found.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  // Fetch authoritative server-side quote whenever size or quantity changes
  useEffect(() => {
    if (!product) return
    let active = true
    const params = new URLSearchParams({ quantity: String(quantity) })
    if (selectedSize?.id) params.set('size_id', String(selectedSize.id))
    apiClient
      .get(`/catalog/products/${product.slug}/quote/?${params.toString()}`)
      .then((res) => {
        if (active) setQuote(res.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [product, selectedSize, quantity])

  const handleAddToCart = async () => {
    if (!product) return
    await addToCart({
      product_id: product.id,
      size_id: selectedSize?.id || null,
      quantity,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2500)
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 animate-pulse grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-[4/5] bg-ivory-dark" />
        <div className="space-y-4">
          <div className="h-4 w-32 bg-ivory-dark" />
          <div className="h-10 w-3/4 bg-ivory-dark" />
          <div className="h-24 w-full bg-ivory-dark" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-24 text-center space-y-5">
        <h1 className="font-serif text-3xl text-charcoal">{error || 'Product not found'}</h1>
        <Link to="/shop" className="inline-block text-[11px] uppercase tracking-[0.18em] bg-espresso text-ivory px-6 py-3 rounded-[2px]">
          Back to Shop
        </Link>
      </div>
    )
  }

  const displayName = product.name.replace(/^\[DEMO\]\s*/i, '')
  const waMsg = `Hello Asili Creations, I am interested in ${displayName}${
    selectedSize ? `, size ${selectedSize.label}` : ''
  } (qty: ${quantity}). I would like to enquire about this product.`

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-bronze hover:text-charcoal mb-9 transition-editorial font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] bg-ivory border border-hairline overflow-hidden">
            {selectedImage ? (
              <img src={selectedImage} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-bronze/60">
                Asili Creations
              </div>
            )}
            {product.is_demo && (
              <span className="absolute top-4 left-4 bg-espresso/85 text-ivory text-[10px] uppercase tracking-[0.18em] px-3 py-1 rounded-[2px]">
                Sample Listing
              </span>
            )}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.image)}
                  className={`w-20 h-20 border shrink-0 overflow-hidden transition-editorial ${
                    selectedImage === img.image ? 'border-bronze' : 'border-hairline opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.image} alt={img.alt_text || displayName} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2.5 border-b border-hairline pb-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">
              {product.category_name}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-[-0.02em] leading-[1.08]">
              {displayName}
            </h1>
            {product.design_pattern && (
              <p className="text-sm text-taupe italic">{product.design_pattern}</p>
            )}
            <div className="pt-3 flex flex-wrap items-baseline gap-3">
              {quote?.is_negotiated ? (
                <span className="font-serif text-3xl text-bronze">Negotiated Pricing</span>
              ) : (
                <span className="tabular-nums font-serif text-3xl text-charcoal">
                  {formatKSh(quote?.unit_price || product.base_price)}
                  <span className="text-sm font-sans text-taupe ml-1.5">/ piece</span>
                </span>
              )}
              {quote?.bulk_discount_applied && (
                <span className="text-[10px] uppercase tracking-[0.14em] text-bronze bg-ivory px-2.5 py-1 border border-bronze/40 rounded-[2px] font-medium">
                  Bulk tier applied ({quote.tier_applied})
                </span>
              )}
            </div>
            {product.is_demo && (
              <p className="text-xs text-taupe pt-1">
                Note: This is a sample listing with placeholder pricing. Update actual details in Admin Dashboard.
              </p>
            )}
          </div>

          <p className="text-taupe leading-[1.7] max-w-[56ch]">{product.description}</p>
          <p className="text-xs uppercase tracking-[0.14em] text-bronze bg-ivory border border-hairline px-3.5 py-2.5">
            Handmade to order in Nakuru — production timeline &amp; final pricing confirmed via WhatsApp.
          </p>

          {/* Size selector */}
          {product.available_sizes?.length > 0 && (
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-charcoal font-medium">
                Select Size: <span className="text-bronze">{selectedSize?.label}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.available_sizes.map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 text-xs rounded-[2px] border transition-editorial ${
                      selectedSize?.id === size.id
                        ? 'bg-espresso text-ivory border-espresso'
                        : 'bg-ivory text-charcoal border-hairline hover:border-bronze'
                    }`}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity selector */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-charcoal font-medium">Quantity</p>
            <div className="flex flex-wrap items-center gap-6">
              <div className="inline-flex items-center border border-hairline bg-ivory rounded-[2px]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 hover:bg-ivory-dark transition-editorial"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="tabular-nums w-16 text-center bg-transparent text-sm text-charcoal focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="p-3 hover:bg-ivory-dark transition-editorial"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {quote && !quote.is_negotiated && (
                <p className="text-sm text-taupe">
                  Estimated subtotal:{' '}
                  <span className="tabular-nums font-medium text-charcoal">{formatKSh(quote.line_total)}</span>
                </p>
              )}
            </div>
          </div>

          {/* Bulk pricing table */}
          {product.price_tiers?.length > 0 && (
            <div className="border border-hairline bg-ivory p-5 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">
                Automatic Quantity Pricing
              </p>
              <table className="w-full text-sm">
                <thead className="border-b border-hairline text-[11px] uppercase tracking-[0.14em] text-taupe">
                  <tr>
                    <th className="text-left py-2 font-medium">Quantity</th>
                    <th className="text-right py-2 font-medium">Price / Piece</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {product.price_tiers.map((tier) => (
                    <tr key={tier.id}>
                      <td className="py-2.5 text-charcoal">
                        {tier.min_quantity}
                        {tier.max_quantity ? `–${tier.max_quantity}` : '+'} pcs
                      </td>
                      <td className="py-2.5 text-right font-medium text-charcoal">
                        {tier.is_negotiated ? 'Negotiated' : formatKSh(tier.unit_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink px-6 py-4 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" /> Added to Cart
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" strokeWidth={1.6} /> Add to Cart
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="border border-hairline bg-ivory px-5 py-4 rounded-[2px] text-[11px] uppercase tracking-[0.18em] text-charcoal hover:border-bronze hover:text-bronze transition-editorial font-medium"
            >
              View Cart
            </button>
          </div>

          <div className="pt-1 space-y-2.5">
            <WhatsAppLink message={waMsg} label="Enquire on WhatsApp" className="w-full justify-center" />
            <WhatsAppLink
              message={`Hello Asili Creations, I would like to request a custom design based on ${displayName} (preferred colors/size/quantity: ).`}
              label="Request Custom Design on WhatsApp"
              variant="gold"
              className="w-full justify-center"
            />
            <p className="text-xs text-taupe leading-relaxed">
              Need custom colours, sizes, or matching sets? Message us directly on WhatsApp.
            </p>
          </div>

          {product.additional_info && (
            <div className="border-t border-hairline pt-5 text-sm text-taupe leading-[1.7]">
              <p className="text-[11px] uppercase tracking-[0.18em] text-charcoal font-medium mb-2">
                Additional Information
              </p>
              <p>{product.additional_info}</p>
            </div>
          )}
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-24 pt-14 border-t border-hairline">
          <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mb-1.5">
            Continue Exploring
          </p>
          <h2 className="font-serif text-3xl text-charcoal mb-10 tracking-[-0.015em]">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
