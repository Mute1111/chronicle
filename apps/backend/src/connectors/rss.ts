import Parser from 'rss-parser'
import { FeedItem, Source } from '@chronicle/shared'
import crypto from 'crypto'

const parser = new Parser({
  timeout: 10000,
  headers: { 'User-Agent': 'Chronicle Feed Reader/0.1' },
})

export async function fetchRss(source: Source): Promise<FeedItem[]> {
  const url = source.config.url
  if (!url) throw new Error('RSS source missing url in config')

  const feed = await parser.parseURL(url)

  return (feed.items || []).slice(0, 50).map((item): FeedItem => {
    const id = crypto
      .createHash('md5')
      .update(ss::)
      .digest('hex')

    // Extract first image from content if available
    const imgMatch = item.content?.match(/<img[^>]+src="([^">]+)"/)
    const mediaUrl = imgMatch?.[1] ?? item.enclosure?.url

    return {
      id:          ss:,
      source:      'rss',
      type:        'article',
      title:       item.title        ?? 'Untitled',
      summary:     item.contentSnippet?.slice(0, 300),
      mediaUrl,
      author:      item.creator      ?? feed.title ?? 'Unknown',
      publishedAt: item.pubDate
                     ? new Date(item.pubDate).toISOString()
                     : new Date().toISOString(),
      tags:        item.categories   ?? [],
      sourceUrl:   item.link         ?? url,
      saved:       false,
      read:        false,
    }
  })
}
