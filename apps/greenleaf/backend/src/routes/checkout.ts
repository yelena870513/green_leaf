import { Router } from 'express'
import { z } from 'zod'
import { ApiError, asyncHandler, zodToApiError } from '../middleware/error-handler.js'
import { placeOrder } from '../services/order-service.js'
import { validatePromoCode } from '../services/promo-service.js'
import { shouldCrashOnPromoCode } from './promo.js'
import { logger } from '../lib/logger.js'

const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  qty: z.number().int().positive().max(99)
})

const checkoutSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  email: z.string().trim().email('Valid email is required.'),
  address: z.string().trim().min(1, 'Shipping address is required.'),
  items: z.array(checkoutItemSchema).min(1, 'At least one item is required.'),
  promo: z.string().optional().nullable()
})

export const checkoutRouter = Router()

checkoutRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    // The G-PROMO-500 defect also triggers when the literal EXPIRED20 is
    // submitted via the checkout payload, mirroring the /api/promo/validate
    // crash gate so learners can reproduce the 500 from either entry point.
    const promoFromBody = (req.body as { promo?: unknown } | undefined)?.promo
    if (shouldCrashOnPromoCode(promoFromBody)) {
      throw new Error('Unhandled promo crash')
    }

    const parsed = checkoutSchema.safeParse(req.body)
    if (!parsed.success) throw zodToApiError(parsed.error)
    const data = parsed.data

    if (data.promo !== undefined && data.promo !== null && data.promo.trim().length > 0) {
      const validation = validatePromoCode(data.promo)
      if (!validation.ok) {
        throw new ApiError(400, 'invalid_promo', 'Invalid promo code')
      }
    }

    const order = placeOrder({
      name: data.name,
      email: data.email,
      address: data.address,
      items: data.items,
      promo: data.promo ?? null
    })

    logger.info(
      { orderId: order.orderId, total: order.totalAmount, items: order.itemCount },
      'order placed'
    )

    res.status(201).json({
      orderId: order.orderId,
      totalAmount: order.totalAmount,
      promoApplied: order.promoApplied
    })
  })
)
