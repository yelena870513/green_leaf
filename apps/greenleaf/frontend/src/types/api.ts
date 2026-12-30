export interface Product {
  id: string
  title: string
  description: string
  price: number
  emoji: string
}

export interface ProductsResponse {
  products: Product[]
}

export interface LabInfo {
  labId: string
  description?: string
  defects: Record<string, boolean>
}

export interface PromoSuccessResponse {
  valid: true
  code: string
  discountPct: number
}

export interface PromoRejectionResponse {
  valid: false
  error: string
}

export type PromoResponse = PromoSuccessResponse | PromoRejectionResponse

export interface CheckoutSuccessResponse {
  orderId: string
  totalAmount: number
  promoApplied: string | null
}

export interface ApiErrorPayload {
  error?: {
    code?: string
    message?: string
    fields?: Array<{ field: string; message: string }>
  }
}
