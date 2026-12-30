import type { Defect, DefectContext } from '@shared/defect-framework'

// Hook bucket consumed by the promo + checkout routes. When non-empty,
// any payload whose `code` (or `promo`) field is the case-sensitive
// literal string `EXPIRED20` causes the route to throw an unhandled
// exception. The throw bypasses zod validation (which would emit a tidy
// 400) and bubbles to the global error handler so the wire response is
// a generic HTTP 500 — exactly what the spec asks the learner to surface
// in the Network tab. Without the defect applied, EXPIRED20 is rejected
// like any other invalid promo code (HTTP 400).
const BUCKET = 'greenleaf-promo-crash-on-expired20'

const defect: Defect = {
  id: 'G-PROMO-500',
  description:
    'GreenLeaf promo validation returns 500 when the case-sensitive literal `EXPIRED20` is submitted: the backend does not gate the input and the unhandled throw surfaces as a generic Internal Server Error on the wire.',
  apply(ctx: DefectContext): void {
    const bucket = (ctx.hooks.get(BUCKET) as unknown[] | undefined) ?? []
    bucket.push(true)
    ctx.hooks.set(BUCKET, bucket)
  }
}

export default defect
