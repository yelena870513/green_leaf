// Promo code engine. The active whitelist is a small map of code -> discount
// percentage. Codes outside the whitelist are rejected via PromoRejection so
// the route layer can emit a clean 400 with a friendly message. The literal
// `EXPIRED20` is in the rejection set (not the whitelist) so its baseline
// behaviour matches "any other invalid code"; the G-PROMO-500 defect upgrades
// that rejection to an unhandled 500 *before* this service is consulted.
export interface PromoSuccess {
  ok: true
  code: string
  discountPct: number
}

export interface PromoRejection {
  ok: false
  code: string
  reason: string
}

export type PromoResult = PromoSuccess | PromoRejection

const WHITELIST: ReadonlyMap<string, number> = new Map<string, number>([
  ['SAVE10', 10],
  ['FRESH5', 5]
])

export function validatePromoCode(code: string): PromoResult {
  const trimmed = code.trim()
  if (trimmed.length === 0) {
    return { ok: false, code, reason: 'Promo code must not be empty.' }
  }

  const upper = trimmed.toUpperCase()
  const discountPct = WHITELIST.get(upper)
  if (discountPct === undefined) {
    return { ok: false, code: upper, reason: 'Invalid promo code' }
  }
  return { ok: true, code: upper, discountPct }
}

export function applyDiscount(subtotal: number, discountPct: number): number {
  const factor = Math.max(0, Math.min(100, discountPct)) / 100
  const total = subtotal * (1 - factor)
  return Math.round(total * 100) / 100
}
