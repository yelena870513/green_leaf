import type { RequestHandler } from 'express'
import { getActiveConfig } from '../lib/active-config.js'

interface LabInfoResponse {
  labId: string
  description?: string
  defects: Record<string, boolean>
}

export const labInfoHandler: RequestHandler = (_req, res) => {
  const cfg = getActiveConfig()
  const body: LabInfoResponse = {
    labId: cfg.id,
    defects: cfg.defects
  }
  if (cfg.description !== undefined) {
    body.description = cfg.description
  }
  res.status(200).json(body)
}
