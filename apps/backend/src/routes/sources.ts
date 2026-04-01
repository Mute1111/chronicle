import { Router } from 'express'
import { db } from '../db'
import { sources } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export const sourcesRouter = Router()

sourcesRouter.get('/', async (_req, res) => {
  const all = await db.select().from(sources)
  res.json(all.map(s => ({ ...s, config: JSON.parse(s.config), enabled: Boolean(s.enabled) })))
})

sourcesRouter.post('/', async (req, res) => {
  try {
    const { type, label, config } = req.body
    const id = randomUUID()
    await db.insert(sources).values({
      id, type, label,
      config:    JSON.stringify(config),
      enabled:   true,
      createdAt: new Date().toISOString(),
    })
    res.status(201).json({ id })
  } catch (err) {
    res.status(500).json({ error: 'Failed to add source' })
  }
})

sourcesRouter.patch('/:id', async (req, res) => {
  try {
    const { enabled, label } = req.body
    const updates: Record<string, unknown> = {}
    if (enabled !== undefined) updates.enabled = enabled
    if (label   !== undefined) updates.label   = label
    await db.update(sources).set(updates).where(eq(sources.id, req.params.id))
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to update source' })
  }
})

sourcesRouter.delete('/:id', async (req, res) => {
  try {
    await db.delete(sources).where(eq(sources.id, req.params.id))
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete source' })
  }
})
