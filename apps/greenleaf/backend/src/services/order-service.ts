import { ulid } from 'ulid'
import { db } from '../db/index.js'
import { applyDiscount, validatePromoCode } from './promo-service.js'
import { findProductById, type Product } from './product-service.js'
import { ApiError } from '../middleware/error-handler.js'

export interface CheckoutItemInput {
  productId: string
  qty: number
}

export interface CheckoutInput {
  name: string
  email: string
  address: string
  items: CheckoutItemInput[]
  promo?: string | null
}

export interface PlacedOrder {
  orderId: string
  totalAmount: number
  promoApplied: string | null
  itemCount: number
}

interface ResolvedItem {
  product: Product
  qty: number
}

function resolveItems(items: CheckoutItemInput[]): ResolvedItem[] {
  if (items.length === 0) {
    throw new ApiError(400, 'cart_empty', 'Cannot checkout with an empty cart.')
  }
  const resolved: ResolvedItem[] = []
  for (const item of items) {
    const product = findProductById(item.productId)
    if (!product) {
      throw new ApiError(400, 'unknown_product', `Unknown product id: ${item.productId}.`)
    }
    resolved.push({ product, qty: item.qty })
  }
  return resolved
}

function computeSubtotal(resolved: ResolvedItem[]): number {
  let subtotal = 0
  for (const { product, qty } of resolved) {
    subtotal += product.price * qty
  }
  return Math.round(subtotal * 100) / 100
}

export function placeOrder(input: CheckoutInput): PlacedOrder {
  const resolved = resolveItems(input.items)
  const subtotal = computeSubtotal(resolved)

  let total = subtotal
  let promoApplied: string | null = null

  if (input.promo && input.promo.trim().length > 0) {
    const result = validatePromoCode(input.promo)
    if (!result.ok) {
      throw new ApiError(400, 'invalid_promo', result.reason)
    }
    total = applyDiscount(subtotal, result.discountPct)
    promoApplied = result.code
  }

  const userId = ulid()
  const orderId = ulid()
  const createdAt = new Date().toISOString()

  const tx = db.transaction(() => {
    db.prepare('INSERT INTO users (id, name, email) VALUES (?, ?, ?)').run(
      userId,
      input.name,
      input.email
    )
    db.prepare(
      `INSERT INTO orders (id, user_id, total_amount, order_status, promo_applied, created_at)
       VALUES (?, ?, ?, 'placed', ?, ?)`
    ).run(orderId, userId, total, promoApplied, createdAt)
  })

  tx()

  const itemCount = resolved.reduce((acc, { qty }) => acc + qty, 0)
  return { orderId, totalAmount: total, promoApplied, itemCount }
}
