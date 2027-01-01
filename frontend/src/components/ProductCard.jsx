import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { formatKSh } from '../utils/format'

export default function ProductCard({ product, selectedSize = '' }) {
  const image = product.primary_image
  const hasBulk = product.price_tiers && product.price_tiers.length > 1
  const cleanName = product.name.replace(/^\[DEMO\]\s*/i, '')
  const pricesBySize = new Map(
    (product.size_prices || []).map((sizePrice) => [String(sizePrice.size), Number(sizePrice.price)])
  )
  const availableSizes = product.available_sizes || []
  const priceForSize = (sizeId) => pricesBySize.get(String(sizeId)) ?? Number(product.base_price)
  const sizePrices = availableSizes.length
    ? availableSizes.map((size) => priceForSize(size.id))
    : [Number(product.base_price)]
  const selectedPrice = selectedSize
    ? priceForSize(selectedSize)
    : null
  const minPrice = selectedPrice ?? Math.min(...sizePrices)
  const maxPrice = selectedPrice ?? Math.max(...sizePrices)
  const displayPrice = minPrice === maxPrice
    ? formatKSh(minPrice)
    : `${formatKSh(minPrice)} – ${formatKSh(maxPrice)}`

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group block bg-ivory border border-hairline hover:border-bronze/50 hover:shadow-[0_14px_34px_rgba(29,23,20,0.06)] transition-editorial focus:outline-none focus-visible:ring-1 focus-visible:ring-bronze"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-linen">
        {image ? (
          <img
            src={image}
            alt={cleanName}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-bronze/55 font-serif text-lg">
            Asili Creations
          </div>
        )}
        {product.is_demo && (
          <span className="absolute top-3 left-3 bg-espresso/85 text-ivory text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-[2px]">
            Sample Item
          </span>
        )}
      </div>
      <div className="p-5 space-y-1.5 border-t border-hairline/80">
        <p className="text-[10px] uppercase tracking-[0.18em] text-bronze font-medium">
          {product.category_name}
        </p>
        <h3 className="font-serif text-[22px] text-charcoal group-hover:text-bronze transition-editorial leading-snug">
          {cleanName}
        </h3>
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-baseline gap-2">
            <p className="tabular-nums text-sm font-medium text-charcoal">
              {displayPrice}
            </p>
            {hasBulk && (
              <p className="text-[11px] text-taupe">· Bulk tiers</p>
            )}
          </div>
          <span className="inline-flex items-center gap-0.5 text-[10px] uppercase tracking-[0.16em] text-bronze opacity-75 group-hover:opacity-100 transition-editorial">
            View
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
  )
}
