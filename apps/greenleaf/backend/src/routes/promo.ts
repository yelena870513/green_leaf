import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler, zodToApiError } from '../middleware/error-handler.js'
import { validatePromoCode } from '../services/promo-service.js'
import { getHookBucket } from '../lib/defect-context.js'

const promoSchema = z.object({
  code: z.string().min(1, 'Promo code is required.')
})

export const EXPIRED_PROMO_CODE = 'EXPIRED20'

// A defect can push a sentinel into this bucket. When non-empty AND the
// submitted code is the case-sensitive literal `EXPIRED20`, the route throws
// an unhandled exception so the wire response is a generic HTTP 500 — exactly
// what the spec asks the learner to surface in the Network tab. Without the
// defect, `EXPIRED20` is rejected via the regular invalid-code path (HTTP 400).
export const PROMO_CRASH_BUCKET = 'greenleaf-promo-crash-on-expired20'

function isPromoCrashActive(): boolean {
  return getHookBucket<unknown>(PROMO_CRASH_BUCKET).length > 0
}

export function shouldCrashOnPromoCode(rawCode: unknown): boolean {
  if (typeof rawCode !== 'string') return false
  return isPromoCrashActive() && rawCode === EXPIRED_PROMO_CODE
}

export const promoRouter = Router()

promoRouter.post(
  '/validate',
  asyncHandler(async (req, res) => {
    if (shouldCrashOnPromoCode((req.body as { code?: unknown } | undefined)?.code)) {
      throw new Error('Unhandled promo crash')
    }

    const parsed = promoSchema.safeParse(req.body)
    if (!parsed.success) throw zodToApiError(parsed.error)

    const result = validatePromoCode(parsed.data.code)
    if (!result.ok) {
      res.status(400).json({
        valid: false,
        error: 'Invalid promo code'
      })
      return
    }

    res.status(200).json({
      valid: true,
      code: result.code,
      discountPct: result.discountPct
    })
  })
)
