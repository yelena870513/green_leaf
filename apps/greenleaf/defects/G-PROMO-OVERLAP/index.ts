import type { Defect, DefectContext } from '@shared/defect-framework'

// Frontend-only defect. The active id is broadcast to the browser via
// /api/lab-info.defects; the Checkout form reads that map and, at viewport
// widths below 768px, the "Apply Promo" wrapper is given absolute positioning
// + a positive z-index so it visually overlaps the "Submit Order" button and
// makes it unclickable. Baseline rendering keeps both buttons stacked.
const BUCKET = 'frontend-checkout-promo-overlap-768'

const defect: Defect = {
  id: 'G-PROMO-OVERLAP',
  description:
    'GreenLeaf Checkout form overlays the "Apply Promo" button on top of the "Submit Order" button at viewport widths below 768px, making the Submit control unclickable on mobile devices.',
  apply(ctx: DefectContext): void {
    const bucket = (ctx.hooks.get(BUCKET) as unknown[] | undefined) ?? []
    bucket.push(true)
    ctx.hooks.set(BUCKET, bucket)
  }
}

export default defect
