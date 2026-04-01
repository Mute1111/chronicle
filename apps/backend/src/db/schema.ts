import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

export const sources = sqliteTable('sources', {
  id:          text('id').primaryKey(),
  type:        text('type').notNull(),
  label:       text('label').notNull(),
  config:      text('config').notNull(),   // JSON string
  enabled:     integer('enabled', { mode: 'boolean' }).default(true),
  lastFetched: text('last_fetched'),
  createdAt:   text('created_at').notNull(),
})

export const feedItems = sqliteTable('feed_items', {
  id:          text('id').primaryKey(),
  source:      text('source').notNull(),
  type:        text('type').notNull(),
  title:       text('title').notNull(),
  summary:     text('summary'),
  body:        text('body'),
  mediaUrl:    text('media_url'),
  embedUrl:    text('embed_url'),
  author:      text('author').notNull(),
  publishedAt: text('published_at').notNull(),
  tags:        text('tags').notNull(),     // JSON string
  sourceUrl:   text('source_url').notNull(),
  saved:       integer('saved', { mode: 'boolean' }).default(false),
  read:        integer('read', { mode: 'boolean' }).default(false),
  biasScore:   real('bias_score'),
  toxicScore:  real('toxic_score'),
  fetchedAt:   text('fetched_at').notNull(),
})

export const prefs = sqliteTable('prefs', {
  id:                   integer('id').primaryKey(),
  topics:               text('topics').notNull(),         // JSON string
  blockedKeywords:      text('blocked_keywords').notNull(),
  showNsfw:             integer('show_nsfw', { mode: 'boolean' }).default(false),
  theme:                text('theme').default('system'),
  biasFilterThreshold:  real('bias_filter_threshold').default(0.7),
  refreshIntervalMins:  integer('refresh_interval_mins').default(30),
})
