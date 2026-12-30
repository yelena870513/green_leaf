import { db } from '../db/index.js'

export interface Product {
  id: string
  title: string
  description: string
  price: number
  emoji: string
}

interface ProductRow {
  id: string
  title: string
  description: string
  price: number
  emoji: string
}

export function listProducts(): Product[] {
  const rows = db
    .prepare('SELECT id, title, description, price, emoji FROM products ORDER BY title ASC')
    .all() as ProductRow[]
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    emoji: row.emoji
  }))
}

export function findProductById(id: string): Product | null {
  const row = db
    .prepare('SELECT id, title, description, price, emoji FROM products WHERE id = ?')
    .get(id) as ProductRow | undefined
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    emoji: row.emoji
  }
}
