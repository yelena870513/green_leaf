import type { JSX } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatCurrency } from '../lib/format'
import type { CheckoutSuccessResponse } from '../types/api'

interface SuccessState {
  order?: CheckoutSuccessResponse
}

export default function Success(): JSX.Element {
  const location = useLocation()
  const state = location.state as SuccessState | null
  const order = state?.order

  if (!order) {
    return (
      <section className="text-center py-16" data-testid="success-missing">
        <h1 className="text-2xl font-bold text-stone-800">No recent order found</h1>
        <p className="text-stone-600 mt-2">Your order details are no longer available.</p>
        <Link
          to="/"
          className="inline-block mt-6 px-4 py-2 rounded-lg bg-leaf-600 text-white font-medium hover:bg-leaf-700"
          data-testid="success-home-cta"
        >
          Back to Catalog
        </Link>
      </section>
    )
  }

  return (
    <section
      className="bg-white rounded-xl border border-leaf-200 p-8 text-center"
      data-testid="success-section"
    >
      <div className="text-6xl mb-4" aria-hidden="true">
        ✅
      </div>
      <h1 className="text-3xl font-bold text-leaf-800">Order placed!</h1>
      <p className="text-stone-700 mt-2">
        Thanks — we&apos;re packing your groceries now.
      </p>
      <dl className="mt-6 inline-grid grid-cols-2 gap-x-6 gap-y-2 text-left">
        <dt className="font-medium text-stone-600">Order ID</dt>
        <dd className="font-mono text-sm" data-testid="success-order-id">
          {order.orderId}
        </dd>
        <dt className="font-medium text-stone-600">Total</dt>
        <dd className="font-semibold text-leaf-800" data-testid="success-total">
          {formatCurrency(order.totalAmount)}
        </dd>
        {order.promoApplied !== null && (
          <>
            <dt className="font-medium text-stone-600">Promo</dt>
            <dd className="font-medium" data-testid="success-promo">
              {order.promoApplied}
            </dd>
          </>
        )}
      </dl>
      <div className="mt-6">
        <Link
          to="/"
          className="inline-block px-4 py-2 rounded-lg bg-leaf-600 text-white font-medium hover:bg-leaf-700"
          data-testid="success-continue-cta"
        >
          Continue Shopping
        </Link>
      </div>
    </section>
  )
}
