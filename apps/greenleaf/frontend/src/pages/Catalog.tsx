import { useEffect, useState, type JSX } from 'react'
import { apiGet, ApiError } from '../api/client'
import { useCart } from '../contexts/CartContext'
import { formatCurrency } from '../lib/format'
import type { Product, ProductsResponse } from '../types/api'

export default function Catalog(): JSX.Element {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { addItem } = useCart()

  useEffect(() => {
    let cancelled = false
    async function load(): Promise<void> {
      try {
        const data = await apiGet<ProductsResponse>('/api/products')
        if (!cancelled) {
          setProducts(data.products)
          setLoading(false)
        }
      } catch (err) {
        if (cancelled) return
        const message =
          err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Catalog unavailable'
        setError(message)
        setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <div className="text-center py-12 text-stone-600" data-testid="catalog-loading">
        Loading catalog…
      </div>
    )
  }

  if (error !== null) {
    return (
      <div
        className="bg-rose-50 border border-rose-200 text-rose-700 rounded p-4"
        role="alert"
        data-testid="catalog-error"
      >
        {error}
      </div>
    )
  }

  return (
    <section data-testid="catalog-section">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-leaf-800">Today&apos;s Harvest</h1>
        <p className="text-stone-600 mt-1">Local, organic, and ethically sourced.</p>
      </header>
      <ul
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        data-testid="catalog-grid"
      >
        {products.map((product) => (
          <li
            key={product.id}
            className="bg-white rounded-xl shadow-sm border border-leaf-100 p-5 flex flex-col"
            data-testid={`product-card-${product.id}`}
          >
            <div className="text-5xl mb-3" aria-hidden="true">
              {product.emoji}
            </div>
            <h2 className="font-semibold text-lg text-stone-900">{product.title}</h2>
            <p className="text-sm text-stone-600 mt-1 flex-1">{product.description}</p>
            <div className="mt-4 flex items-center justify-between">
              <span
                className="text-leaf-700 font-bold"
                data-testid={`product-price-${product.id}`}
              >
                {formatCurrency(product.price)}
              </span>
              <button
                type="button"
                onClick={() => addItem(product)}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-leaf-600 to-emerald-600 text-white text-sm font-medium hover:from-leaf-700 hover:to-emerald-700 transition-colors"
                data-testid={`add-to-cart-btn-${product.id}`}
              >
                Add to Cart
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
