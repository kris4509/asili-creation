import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import apiClient from '../api/client'
import ProductCard from '../components/ProductCard'

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [collections, setCollections] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '')

  const activeCategory = searchParams.get('category') || ''
  const activeCollection = searchParams.get('collection') || ''
  const activeSize = searchParams.get('size') || ''
  const activeSort = searchParams.get('sort') || 'newest'
  const activeMin = searchParams.get('min_price') || ''
  const activeMax = searchParams.get('max_price') || ''

  useEffect(() => {
    Promise.all([
      apiClient.get('/catalog/categories/'),
      apiClient.get('/catalog/collections/'),
    ])
      .then(([catRes, colRes]) => {
        setCategories(catRes.data || [])
        setCollections(colRes.data || [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    const params = new URLSearchParams()
    if (activeCategory) params.set('category', activeCategory)
    if (activeCollection) params.set('collection', activeCollection)
    if (activeSize) params.set('size', activeSize)
    if (activeSort) params.set('sort', activeSort)
    if (activeMin) params.set('min_price', activeMin)
    if (activeMax) params.set('max_price', activeMax)
    const s = searchParams.get('search')
    if (s) params.set('search', s)

    apiClient
      .get(`/catalog/products/?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.data?.results || res.data || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [activeCategory, activeCollection, activeSize, activeSort, activeMin, activeMax, searchParams])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'category') next.delete('size')
    setSearchParams(next)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    updateParam('search', searchInput.trim())
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearchParams(new URLSearchParams())
  }

  const currentCat = categories.find((c) => c.slug === activeCategory)
  const sizeOptions = currentCat
    ? currentCat.applicable_sizes || []
    : Array.from(
        new Map(
          categories.flatMap((c) => c.applicable_sizes || []).map((s) => [s.id, s])
        ).values()
      )

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
      <div className="border-b border-hairline pb-8 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-bronze font-medium">Catalogue</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-[-0.02em]">
            {currentCat ? currentCat.name : 'Shop All Pieces'}
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex items-center border-b border-charcoal/35 focus-within:border-bronze pb-2 w-full md:w-72 transition-editorial">
          <Search className="w-4 h-4 text-bronze mr-2.5 shrink-0" strokeWidth={1.6} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products..."
            className="bg-transparent text-sm w-full text-charcoal focus:outline-none placeholder:text-taupe/70"
          />
          {searchInput && (
            <button type="button" onClick={() => { setSearchInput(''); updateParam('search', '') }} aria-label="Clear search">
              <X className="w-4 h-4 text-taupe hover:text-charcoal" />
            </button>
          )}
        </form>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-12 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-bronze font-medium mr-1">
          <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.6} /> Filter:
        </span>

        <select
          value={activeCategory}
          onChange={(e) => updateParam('category', e.target.value)}
          aria-label="Filter by category"
          className="bg-ivory border border-hairline rounded-[2px] px-3.5 py-2.5 text-charcoal focus:outline-none focus:border-bronze transition-editorial"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>

        {collections.length > 0 && (
          <select
            value={activeCollection}
            onChange={(e) => updateParam('collection', e.target.value)}
            aria-label="Filter by collection"
            className="bg-ivory border border-hairline rounded-[2px] px-3.5 py-2.5 text-charcoal focus:outline-none focus:border-bronze transition-editorial"
          >
            <option value="">All Collections</option>
            {collections.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        )}

        {sizeOptions.length > 0 && (
          <select
            value={activeSize}
            onChange={(e) => updateParam('size', e.target.value)}
            aria-label="Filter by size"
            className="bg-ivory border border-hairline rounded-[2px] px-3.5 py-2.5 text-charcoal focus:outline-none focus:border-bronze transition-editorial"
          >
            <option value="">All Sizes</option>
            {sizeOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        )}

        <select
          value={activeSort}
          onChange={(e) => updateParam('sort', e.target.value)}
          aria-label="Sort products"
          className="bg-ivory border border-hairline rounded-[2px] px-3.5 py-2.5 text-charcoal focus:outline-none focus:border-bronze transition-editorial sm:ml-auto"
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        {(activeCategory || activeCollection || activeSize || searchParams.get('search')) && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-bronze underline underline-offset-4 hover:text-charcoal transition-editorial"
          >
            Clear
          </button>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="space-y-3 animate-pulse bg-ivory border border-hairline p-4">
              <div className="aspect-[4/5] bg-ivory-dark" />
              <div className="h-3 w-24 bg-ivory-dark" />
              <div className="h-5 w-48 bg-ivory-dark" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-ivory border border-hairline py-20 text-center space-y-5">
          <p className="font-serif text-2xl text-charcoal">No matching products found.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-[11px] uppercase tracking-[0.18em] bg-espresso text-ivory hover:bg-gold hover:text-espresso-ink px-6 py-3 rounded-[2px] transition-editorial font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} selectedSize={activeSize} />
          ))}
        </div>
      )}
    </div>
  )
}
