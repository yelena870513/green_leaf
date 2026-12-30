import { db } from './index.js'

interface CountRow {
  n: number
}

interface SeedProduct {
  id: string
  title: string
  description: string
  price: number
  emoji: string
}

const SEED_PRODUCTS: ReadonlyArray<SeedProduct> = [
  {
    id: 'p-apples',
    title: 'Organic Apples',
    description: 'Crisp Honeycrisp apples from regenerative orchards. Sold per pound.',
    price: 4.99,
    emoji: '🍎'
  },
  {
    id: 'p-kale',
    title: 'Kale Bundle',
    description: 'Curly green kale bundles picked at peak tenderness this morning.',
    price: 3.49,
    emoji: '🥬'
  },
  {
    id: 'p-quinoa',
    title: 'Heirloom Quinoa',
    description: 'Tri-color quinoa from a Bolivian growers co-op. 16 oz bag.',
    price: 7.99,
    emoji: '🌾'
  },
  {
    id: 'p-almonds',
    title: 'Raw Almonds',
    description: 'Single-origin raw almonds, dry-roasted in small batches. 12 oz pouch.',
    price: 9.99,
    emoji: '🥜'
  }
]

const SEED_CREATED_AT = '2026-05-13T00:00:00.000Z'

export function seedProducts(): void {
  const row = db.prepare('SELECT COUNT(*) AS n FROM products').get() as CountRow
  if (row.n > 0) return

  const insert = db.prepare(
    `INSERT INTO products (id, title, description, price, emoji, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  )

  const tx = db.transaction(() => {
    for (const product of SEED_PRODUCTS) {
      insert.run(product.id, product.title, product.description, product.price, product.emoji, SEED_CREATED_AT)
    }
  })

  tx()
}
