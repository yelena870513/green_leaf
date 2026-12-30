import { Router } from 'express'
import { listProducts } from '../services/product-service.js'

export const productsRouter = Router()

productsRouter.get('/', (_req, res) => {
  const products = listProducts()
  res.status(200).json({ products })
})
