import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { formatKSh } from '../utils/format'

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart()

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-24 text-center space-y-6">
        <p className="text-xs uppercase tracking-[0.24em] text-earth">Shopping Cart</p>
        <h1 className="font-serif text-4xl text-charcoal">Your cart is currently empty</h1>
        <p className="text-charcoal-soft text-sm">
          Explore our handcrafted table mats and decorative beaded frames.
        </p>
        <Link
          to="/shop"
          className="inline-block bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink px-7 py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
        >
          Explore Shop
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
      <div className="border-b border-sand/60 pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.24em] text-earth">Shopping Cart</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal mt-1">
          Your Selected Pieces
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 divide-y divide-sand/60 border-b border-sand/60">
          {cart.items.map((item) => (
            <div key={item.id} className="py-6 flex flex-col sm:flex-row gap-6">
              <Link
                to={`/products/${item.product_slug}`}
                className="w-28 h-28 bg-ivory-dark border border-sand/50 shrink-0 overflow-hidden"
              >
                {item.primary_image && (
                  <img
                    src={item.primary_image}
                    alt={item.product_name}
                    className="w-full h-full object-cover"
                  />
                )}
              </Link>

              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <Link
                    to={`/products/${item.product_slug}`}
                    className="font-serif text-2xl text-charcoal hover:text-earth"
                  >
                    {item.product_name.replace(/^\[DEMO\]\s*/i, '')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={loading}
                    aria-label="Remove item"
                    className="text-charcoal-soft hover:text-charcoal p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {item.available_sizes?.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-earth uppercase tracking-[0.14em]">Size:</span>
                    <select
                      value={item.size_id || ''}
                      onChange={(e) => updateItem(item.id, { size_id: e.target.value || null })}
                      className="bg-ivory border border-sand px-2.5 py-1 text-charcoal"
                    >
                      {item.available_sizes.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {item.bulk_discount_applied && (
                  <p className="text-xs text-earth">
                    Bulk pricing applied ({item.tier_applied})
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex items-center border border-sand">
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { quantity: item.quantity - 1 })}
                      disabled={loading}
                      className="p-2 hover:bg-ivory-dark"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-4 text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                      disabled={loading}
                      className="p-2 hover:bg-ivory-dark"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    {item.is_negotiated ? (
                      <p className="text-sm font-medium text-earth">Negotiated (20+ pcs)</p>
                    ) : (
                      <>
                        <p className="text-xs text-charcoal-soft">
                          {formatKSh(item.unit_price)} each
                        </p>
                        <p className="text-base font-medium text-charcoal">
                          {formatKSh(item.line_total)}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="border border-sand bg-ivory-dark/40 p-7 space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl text-charcoal border-b border-sand/60 pb-3">
              Order Summary
            </h2>
            <div className="flex justify-between text-sm">
              <span className="text-taupe">Items ({cart.item_count})</span>
              <span className="tabular-nums font-medium text-charcoal">{formatKSh(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-charcoal-soft leading-relaxed">
              Delivery charges for Nakuru zones are calculated at checkout. Locations outside
              Nakuru are quoted individually.
            </p>
            {cart.has_negotiated_items && (
              <p className="text-xs text-earth border-l-2 border-gold pl-3">
                One or more items qualify for negotiated bulk pricing (20+ pieces). We will
                confirm the final agreed price personally.
              </p>
            )}
            <Link
              to="/checkout"
              className="block text-center bg-espresso text-ivory py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-gold hover:text-espresso-ink transition-editorial"
            >
              Proceed to Checkout
            </Link>
            <Link
              to="/shop"
              className="block text-center text-xs uppercase tracking-[0.18em] text-earth hover:text-charcoal"
            >
              Continue Shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
