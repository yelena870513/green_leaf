import { useState, type FormEvent, type JSX } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiPost, ApiError } from '../api/client'
import { useCart } from '../contexts/CartContext'
import { useDefects } from '../contexts/DefectsContext'
import { formatCurrency } from '../lib/format'
import type {
  CheckoutSuccessResponse,
  PromoResponse,
  PromoSuccessResponse
} from '../types/api'

type PromoState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'applied'; code: string; discountPct: number }
  | { status: 'rejected'; message: string }

function applyDiscount(subtotal: number, discountPct: number): number {
  const factor = Math.max(0, Math.min(100, discountPct)) / 100
  return Math.round(subtotal * (1 - factor) * 100) / 100
}

export default function Checkout(): JSX.Element {
  const { lines, subtotal, clear } = useCart()
  const { hasDefect } = useDefects()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [promo, setPromo] = useState<PromoState>({ status: 'idle' })
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // G-PROMO-OVERLAP wires through DefectsContext. When the flag is on, the
  // Apply Promo button receives absolute positioning at max-md so it visually
  // overlaps the Submit Order button below it; on viewports >= 768px the
  // class becomes inert and the buttons stack normally.
  const overlapActive = hasDefect('G-PROMO-OVERLAP')
  const applyPromoWrapperClasses = overlapActive
    ? 'relative max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-50'
    : 'relative'

  if (lines.length === 0) {
    return (
      <section className="text-center py-16" data-testid="checkout-empty">
        <h1 className="text-2xl font-bold text-stone-800">Nothing to check out</h1>
        <p className="text-stone-600 mt-2">Your cart is empty.</p>
      </section>
    )
  }

  const discount =
    promo.status === 'applied' ? subtotal - applyDiscount(subtotal, promo.discountPct) : 0
  const total = Math.round((subtotal - discount) * 100) / 100

  async function handleApplyPromo(): Promise<void> {
    const trimmed = promoCode.trim()
    if (trimmed.length === 0) {
      setPromo({ status: 'rejected', message: 'Enter a promo code first.' })
      return
    }
    setPromo({ status: 'pending' })
    try {
      const response = await apiPost<PromoResponse>('/api/promo/validate', { code: trimmed })
      if ('valid' in response && response.valid) {
        const ok = response as PromoSuccessResponse
        setPromo({ status: 'applied', code: ok.code, discountPct: ok.discountPct })
      } else {
        setPromo({ status: 'rejected', message: 'Invalid promo code' })
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setPromo({ status: 'rejected', message: 'Invalid promo code' })
        return
      }
      const message = err instanceof Error ? err.message : 'Promo validation failed'
      setPromo({ status: 'rejected', message })
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()
    setSubmitError(null)
    setSubmitting(true)
    try {
      const body = {
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        items: lines.map((line) => ({ productId: line.product.id, qty: line.qty })),
        ...(promo.status === 'applied' ? { promo: promo.code } : {})
      }
      const order = await apiPost<CheckoutSuccessResponse>('/api/checkout', body)
      clear()
      navigate('/success', { state: { order } })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Checkout failed'
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section data-testid="checkout-section">
      <h1 className="text-3xl font-bold text-leaf-800 mb-6">Checkout</h1>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        data-testid="checkout-form"
      >
        <div className="md:col-span-2 bg-white rounded-xl border border-leaf-100 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700" htmlFor="checkout-name">
              Name
            </label>
            <input
              id="checkout-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full border border-stone-300 rounded px-3 py-2"
              data-testid="checkout-name-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700" htmlFor="checkout-email">
              Email
            </label>
            <input
              id="checkout-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border border-stone-300 rounded px-3 py-2"
              data-testid="checkout-email-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700" htmlFor="checkout-address">
              Shipping address
            </label>
            <textarea
              id="checkout-address"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full border border-stone-300 rounded px-3 py-2"
              rows={3}
              data-testid="checkout-address-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700" htmlFor="promo-input">
              Promo code (optional)
            </label>
            <div className="mt-1 flex gap-2 relative">
              <input
                id="promo-input"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="flex-1 border border-stone-300 rounded px-3 py-2"
                data-testid="promo-input"
              />
              <div className={applyPromoWrapperClasses} data-testid="apply-promo-wrapper">
                <button
                  type="button"
                  onClick={() => void handleApplyPromo()}
                  disabled={promo.status === 'pending'}
                  className="px-4 py-2 rounded-lg bg-amber-500 text-white font-medium hover:bg-amber-600 disabled:opacity-60"
                  data-testid="promo-apply-btn"
                >
                  {promo.status === 'pending' ? 'Applying…' : 'Apply Promo'}
                </button>
              </div>
            </div>
            {promo.status === 'applied' && (
              <p className="mt-2 text-sm text-leaf-700" data-testid="promo-applied-msg">
                Promo {promo.code} applied — {promo.discountPct}% off.
              </p>
            )}
            {promo.status === 'rejected' && (
              <p className="mt-2 text-sm text-rose-600" role="alert" data-testid="promo-rejected-msg">
                {promo.message}
              </p>
            )}
          </div>
        </div>
        <aside className="bg-white rounded-xl border border-leaf-100 p-6">
          <h2 className="font-semibold text-stone-800">Order summary</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {lines.map((line) => (
              <li key={line.product.id} className="flex justify-between">
                <span>
                  {line.product.title} × {line.qty}
                </span>
                <span>{formatCurrency(line.product.price * line.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-stone-200 my-3" />
          <div className="text-sm space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-leaf-700">
                <span>Promo discount</span>
                <span data-testid="checkout-discount">-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-leaf-800 pt-2">
              <span>Total</span>
              <span data-testid="checkout-total">{formatCurrency(total)}</span>
            </div>
          </div>
          <div className="mt-6 relative">
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-leaf-600 to-emerald-600 text-white font-semibold hover:from-leaf-700 hover:to-emerald-700 disabled:opacity-60"
              data-testid="checkout-submit-btn"
            >
              {submitting ? 'Placing order…' : 'Submit Order'}
            </button>
          </div>
          {submitError !== null && (
            <p
              className="mt-3 text-sm text-rose-600"
              role="alert"
              data-testid="checkout-error"
            >
              {submitError}
            </p>
          )}
        </aside>
      </form>
    </section>
  )
}
