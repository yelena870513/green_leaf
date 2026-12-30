import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import Database from 'better-sqlite3'
import { indexes, tables } from './schema.js'

// Resolution order (first non-empty wins):
//   1. DB_PATH env var (explicit override)
//   2. ':memory:' when NODE_ENV === 'test' so vitest stays hermetic
//   3. file at <cwd>/database/greenleaf.db otherwise (production default)
function resolveDbPath(): string {
  if (process.env.DB_PATH) return process.env.DB_PATH
  if (process.env.NODE_ENV === 'test') return ':memory:'
  return resolve(process.cwd(), 'database', 'greenleaf.db')
}

const dbPath = resolveDbPath()

if (dbPath !== ':memory:') {
  mkdirSync(dirname(dbPath), { recursive: true })
}

export const db = new Database(dbPath)

if (dbPath !== ':memory:') {
  db.pragma('journal_mode = WAL')
}

db.exec(tables)
db.exec(indexes)
