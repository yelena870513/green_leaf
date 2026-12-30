import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type JSX,
  type ReactNode
} from 'react'
import type { Product } from '../types/api'

export interface CartLine {
  product: Product
  qty: number
}

export interface CartContextValue {
  lines: CartLine[]
  itemCount: number
  subtotal: number
  addItem: (product: Product, qty?: number) => void
  updateQty: (productId: string, qty: number) => void
  removeItem: (productId: string) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }): JSX.Element {
  const [lines, setLines] = useState<CartLine[]>([])

  const addItem = useCallback((product: Product, qty: number = 1) => {
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id)
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id ? { ...line, qty: line.qty + qty } : line
        )
      }
      return [...current, { product, qty }]
    })
  }, [])

  const updateQty = useCallback((productId: string, qty: number) => {
    setLines((current) => {
      if (qty <= 0) {
        return current.filter((line) => line.product.id !== productId)
      }
      return current.map((line) =>
        line.product.id === productId ? { ...line, qty } : line
      )
    })
  }, [])

  const removeItem = useCallback((productId: string) => {
    setLines((current) => current.filter((line) => line.product.id !== productId))
  }, [])

  const clear = useCallback(() => {
    setLines([])
  }, [])

  const value = useMemo<CartContextValue>(() => {
    const itemCount = lines.reduce((acc, line) => acc + line.qty, 0)
    const subtotal = Math.round(
      lines.reduce((acc, line) => acc + line.product.price * line.qty, 0) * 100
    ) / 100
    return { lines, itemCount, subtotal, addItem, updateQty, removeItem, clear }
  }, [lines, addItem, updateQty, removeItem, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return ctx
}
