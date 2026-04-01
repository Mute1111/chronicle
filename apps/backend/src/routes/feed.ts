import { Router } from 'express'
import { db } from '../db'
import { feedItems, sources } from '../db/schema'
import { desc, eq, like, and, or } from 'drizzle-orm'
import { fetchRss } from '../connectors/rss'
import { Source } from '@chronicle/shared'

export const feedRouter = Router()

// GET /feed — paginated, filterable
feedRouter.get('/', async (req, res) => {
  try {
    const page    = parseInt(req.query.page as string)  || 1
    const limit   = parseInt(req.query.limit as string) || 20
    const source  = req.query.source as string
    const tag     = req.query.tag    as string
    const q       = req.query.q      as string
    const saved   = req.query.saved  === 'true'
    const offset  = (page - 1) * limit

    const conditions = []
    if (source) conditions.push(eq(feedItems.source, source))
    if (saved)  conditions.push(eq(feedItems.saved, true))
    if (q)      conditions.push(or(
      like(feedItems.title,   %%),
      like(feedItems.summary, %%),
    ))

    const items = await db
      .select()
      .from(feedItems)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(feedItems.publishedAt))
      .limit(limit)
      .offset(offset)

    const parsed = items.map(item => ({
      ...item,
      tags:   JSON.parse(item.tags   || '[]'),
      saved:  Boolean(item.saved),
      read:   Boolean(item.read),
    }))

    res.json({ items: parsed, page, hasMore: items.length === limit })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch feed' })
  }
})

// POST /feed/refresh — trigger a manual refresh of all sources
feedRouter.post('/refresh', async (_req, res) => {
  try {
    const allSources = await db
      .select()
      .from(sources)
      .where(eq(sources.enabled, true))

    let totalNew = 0
    for (const s of allSources) {
      const source: Source = {
        ...s,
        config:  JSON.parse(s.config),
        enabled: Boolean(s.enabled),
      }
      if (source.type === 'rss') {
        const items = await fetchRss(source)
        for (const item of items) {
          await db
            .insert(feedItems)
            .values({ ...item, tags: JSON.stringify(item.tags), fetchedAt: new Date().toISOString() })
            .onConflictDoNothing()
          totalNew++
        }
        await db
          .update(sources)
          .set({ lastFetched: new Date().toISOString() })
          .where(eq(sources.id, s.id))
      }
    }
    res.json({ ok: true, newItems: totalNew })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Refresh failed' })
  }
})

// PATCH /feed/:id — mark read or saved
feedRouter.patch('/:id', async (req, res) => {
  try {
    const { saved, read } = req.body
    const updates: Record<string, unknown> = {}
    if (saved !== undefined) updates.saved = saved
    if (read  !== undefined) updates.read  = read
    await db.update(feedItems).set(updates).where(eq(feedItems.id, req.params.id))
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Update failed' })
  }
})
