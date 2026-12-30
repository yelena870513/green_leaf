// Express application for GreenLeaf: health, lab-info, catalog, promo,
// checkout. Guest-only flow — no auth, no sessions. Single Node process
// serves both the JSON API and the built frontend bundle.
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import express from 'express'
import { pinoHttp } from 'pino-http'
import { logger } from './lib/logger.js'
import { errorHandler, type ApiErrorBody } from './middleware/error-handler.js'
import { healthHandler } from './routes/health.js'
import { labInfoHandler } from './routes/lab-info.js'
import { productsRouter } from './routes/products.js'
import { promoRouter } from './routes/promo.js'
import { checkoutRouter } from './routes/checkout.js'
import { seedProducts } from './db/seed.js'

seedProducts()

export const app = express()

app.disable('x-powered-by')
app.use(pinoHttp({ logger }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', healthHandler)
app.get('/health', healthHandler)

app.get('/api/lab-info', labInfoHandler)

app.use('/api/products', productsRouter)
app.use('/api/promo', promoRouter)
app.use('/api/checkout', checkoutRouter)

// 404 for unknown API routes (must precede the SPA fallback so unknown
// /api/* paths return JSON, not the SPA shell).
app.use('/api', (_req, res) => {
  const body: ApiErrorBody = {
    error: { code: 'not_found', message: 'Route not found.' }
  }
  res.status(404).json(body)
})

// Static assets + SPA fallback: serve the built frontend if present so a
// single Node process answers both /api/* and /. Absent in tests; absent
// during `npm run dev` (the Vite dev server handles those then).
const moduleDir = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(moduleDir, '..', '..')
const frontendDist = resolve(appRoot, 'frontend', 'dist')

if (existsSync(frontendDist)) {
  app.use(express.static(frontendDist))
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(resolve(frontendDist, 'index.html'))
  })
}

app.use((_req, res) => {
  const body: ApiErrorBody = {
    error: { code: 'not_found', message: 'Route not found.' }
  }
  res.status(404).json(body)
})

app.use(errorHandler)
