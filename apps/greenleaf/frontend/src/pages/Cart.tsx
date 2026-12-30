import type { JSX } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { formatCurrency } from '../lib/format'

export default function Cart(): JSX.Element {
  const { lines, subtotal, itemCount, updateQty, removeItem } = useCart()
  const navigate = useNavigate()

  if (lines.length === 0) {
    return (
      <section className="text-center py-16" data-testid="cart-empty">
        <h1 className="text-2xl font-bold text-stone-800">Your cart is empty</h1>
        <p className="text-stone-600 mt-2">Add fresh groceries from our catalog to get started.</p>
        <Link
          to="/"
          className="inline-block mt-6 px-4 py-2 rounded-lg bg-leaf-600 text-white font-medium hover:bg-leaf-700"
          data-testid="cart-empty-cta"
        >
          Browse Catalog
        </Link>
      </section>
    )
  }

  return (
    <section data-testid="cart-section">
      <h1 className="text-3xl font-bold text-leaf-800 mb-6">
        Your cart <span className="text-stone-500 text-base font-normal">({itemCount} items)</span>
      </h1>
      <ul className="space-y-3" data-testid="cart-lines">
        {lines.map((line) => (
          <li
            key={line.product.id}
            className="bg-white rounded-xl border border-leaf-100 p-4 flex items-center gap-4"
            data-testid={`cart-line-${line.product.id}`}
          >
            <div className="text-3xl" aria-hidden="true">
              {line.product.emoji}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{line.product.title}</p>
              <p className="text-sm text-stone-500">{formatCurrency(line.product.price)} each</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor={`qty-${line.product.id}`}>
                Quantity
              </label>
              <input
                id={`qty-${line.product.id}`}
                type="number"
                min={1}
                max={99}
                value={line.qty}
                onChange={(e) => updateQty(line.product.id, Number(e.target.value))}
                className="w-16 border border-stone-300 rounded px-2 py-1 text-center"
                data-testid={`cart-qty-${line.product.id}`}
              />
              <span className="font-semibold w-20 text-right">
                {formatCurrency(line.product.price * line.qty)}
              </span>
              <button
                type="button"
                onClick={() => removeItem(line.product.id)}
                className="text-rose-600 text-sm hover:underline"
                data-testid={`cart-remove-${line.product.id}`}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 bg-white border border-leaf-100 rounded-xl p-5 flex items-center justify-between">
        <span className="text-stone-700">Subtotal</span>
        <span className="text-xl font-bold text-leaf-800" data-testid="cart-subtotal">
          {formatCurrency(subtotal)}
        </span>
      </div>
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => navigate('/checkout')}
          className="px-5 py-3 rounded-lg bg-gradient-to-r from-leaf-600 to-emerald-600 text-white font-semibold hover:from-leaf-700 hover:to-emerald-700"
          data-testid="proceed-to-checkout-btn"
        >
          Proceed to Checkout
        </button>
      </div>
    </section>
  )
}
