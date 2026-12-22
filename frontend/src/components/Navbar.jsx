import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, ShoppingBag, User, X } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'Our Craft' },
  { to: '/track-order', label: 'Track Order' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { cart } = useCart()
  const { user } = useAuth()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-40 border-b border-hairline transition-editorial ${
        scrolled
          ? 'bg-ivory/92 backdrop-blur-md shadow-[0_4px_24px_rgba(29,23,20,0.04)]'
          : 'bg-ivory'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-6">
        <BrandLogo />

        <nav className="hidden lg:flex items-center gap-8" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `nav-link-underline text-[11px] uppercase tracking-[0.18em] font-medium py-1.5 transition-editorial ${
                  isActive
                    ? 'text-bronze'
                    : 'text-charcoal hover:text-bronze'
                }`
              }
            >
              {({ isActive }) => (
                <span data-active={isActive ? 'true' : 'false'}>{item.label}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          {user?.is_staff && (
            <Link
              to="/admin"
              className="hidden sm:inline-block text-[11px] uppercase tracking-[0.18em] text-bronze hover:text-ivory hover:bg-bronze border border-bronze/50 px-3 py-1.5 rounded-[2px] transition-editorial font-medium"
            >
              Admin
            </Link>
          )}
          <Link
            to="/shop"
            className="hidden md:inline-block bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink px-5 py-2.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
          >
            Shop Now
          </Link>
          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My Account' : 'Sign In'}
            className="text-charcoal hover:text-bronze transition-editorial p-1.5"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </Link>
          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative text-charcoal hover:text-bronze transition-editorial p-1.5"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
            {cart.item_count > 0 && (
              <span className="tabular-nums absolute -top-0.5 -right-1 min-w-[18px] h-[18px] px-1 bg-espresso text-ivory text-[10px] font-semibold flex items-center justify-center rounded-full ring-2 ring-ivory">
                {cart.item_count}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden text-charcoal hover:text-bronze p-1.5 transition-editorial"
            aria-label="Toggle Menu"
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-hairline bg-ivory px-6 py-7 space-y-5 shadow-[0_12px_32px_rgba(29,23,20,0.06)]">
          <div className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block text-xs uppercase tracking-[0.18em] py-3 border-b border-hairline/70 font-medium transition-editorial ${
                    isActive ? 'text-bronze' : 'text-charcoal hover:text-bronze'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <Link
            to="/shop"
            onClick={() => setOpen(false)}
            className="block text-center bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink py-3 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium transition-editorial"
          >
            Shop Now
          </Link>
          {user?.is_staff && (
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="block text-center text-[11px] uppercase tracking-[0.18em] py-2 text-bronze font-medium"
            >
              Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
