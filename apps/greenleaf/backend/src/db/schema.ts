// GreenLeaf storefront schema. Guest-only flow: a synthetic users row is
// written per order so the orders.user_id foreign key remains satisfied
// without requiring authentication.
export const tables = `
CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  price       REAL NOT NULL,
  emoji       TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id    TEXT PRIMARY KEY,
  name  TEXT,
  email TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES users(id),
  total_amount  REAL NOT NULL,
  order_status  TEXT NOT NULL,
  promo_applied TEXT,
  created_at    TEXT NOT NULL
);
`

export const indexes = `
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
`
