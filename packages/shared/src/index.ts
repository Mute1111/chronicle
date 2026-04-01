// ─── Source & content types ───────────────────────────────────────────────────
export type SourceType = 'rss' | 'reddit' | 'youtube' | 'twitter' | 'custom'
export type ContentType = 'article' | 'video' | 'image' | 'thread' | 'post' | 'audio'

// ─── The universal feed item ──────────────────────────────────────────────────
// Every source — RSS article, Reddit post, YouTube video, Tweet —
// gets normalised into this shape before touching the database.
export interface FeedItem {
  id:           string           // 'reddit:r/programming:abc123'
  source:       SourceType
  type:         ContentType
  title:        string
  summary?:     string           // AI-generated in Phase 3
  body?:        string           // full text for in-app reader
  mediaUrl?:    string           // thumbnail or image
  embedUrl?:    string           // YouTube iframe / Reddit video
  author:       string
  publishedAt:  string           // ISO 8601
  tags:         string[]
  sourceUrl:    string           // original link
  saved:        boolean
  read:         boolean
  biasScore?:   number           // 0-1, Phase 3
  toxicScore?:  number           // 0-1, Phase 3
}

// ─── A configured source ──────────────────────────────────────────────────────
export interface Source {
  id:           string
  type:         SourceType
  label:        string
  config:       Record<string, string>   // url, subreddit, channelId, etc
  enabled:      boolean
  lastFetched?: string
}

// ─── User preferences ─────────────────────────────────────────────────────────
export interface UserPrefs {
  topics:               string[]
  blockedKeywords:      string[]
  showNsfw:             boolean
  theme:                'light' | 'dark' | 'system'
  biasFilterThreshold:  number     // 0-1
  refreshIntervalMins:  number     // how often backend re-fetches
}

// ─── API response shapes ──────────────────────────────────────────────────────
export interface FeedResponse {
  items:    FeedItem[]
  total:    number
  page:     number
  hasMore:  boolean
}

export interface ApiError {
  error:    string
  message:  string
  code:     number
}
