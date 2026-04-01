import express     from 'express'
import cors        from 'cors'
import dotenv      from 'dotenv'
import cron        from 'node-cron'
import { db }      from './db'
import { sources, feedItems, prefs } from './db/schema'
import { feedRouter }    from './routes/feed'
import { sourcesRouter } from './routes/sources'
import { fetchRss }      from './connectors/rss'
import { Source }        from '@chronicle/shared'
import { eq }            from 'drizzle-orm'

dotenv.config()

const app  = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: '*' }))
app.use(express.json())

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/feed',    feedRouter)
app.use('/sources', sourcesRouter)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '0.1.0' })
})

// ─── DB init — create default prefs row if missing ───────────────────────────
async function initDb() {
  const existing = await db.select().from(prefs).limit(1)
  if (!existing.length) {
    await db.insert(prefs).values({
      topics:              '[]',
      blockedKeywords:     '[]',
      showNsfw:            false,
      theme:               'system',
      biasFilterThreshold: 0.7,
      refreshIntervalMins: 30,
    })
    console.log('Initialised default preferences')
  }
}

// ─── Background fetch job (every 30 mins) ────────────────────────────────────
async function refreshAllSources() {
  console.log('[cron] Refreshing all sources...')
  const allSources = await db.select().from(sources).where(eq(sources.enabled, true))
  for (const s of allSources) {
    try {
      const source: Source = { ...s, config: JSON.parse(s.config), enabled: Boolean(s.enabled) }
      let items = []
      if (source.type === 'rss') items = await fetchRss(source)
      for (const item of items) {
        await db
          .insert(feedItems)
          .values({ ...item, tags: JSON.stringify(item.tags), fetchedAt: new Date().toISOString() })
          .onConflictDoNothing()
      }
      await db.update(sources).set({ lastFetched: new Date().toISOString() }).where(eq(sources.id, s.id))
    } catch (err) {
      console.error([cron] Failed to refresh source :, err)
    }
  }
  console.log('[cron] Done.')
}

cron.schedule('*/30 * * * *', refreshAllSources)

// ─── Start ────────────────────────────────────────────────────────────────────
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(Chronicle backend running on http://localhost:)
    console.log(Database: ./data/chronicle.db)
  })
})
