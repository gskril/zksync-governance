import { type CacheProfile, cacheControl } from './cache'
import { env } from './env'

export const urls = {
  site: env.BASE_URL.replace(/\/$/, ''),
  indexer: env.INDEXER_URL.replace(/\/$/, ''),
}

/**
 * A markdown response. `body` is `null` for a 404, or `undefined` if the
 * indexer failed. `Vary: Accept` because `/` and the pages also serve this
 * markdown to clients that ask for it (`proxy.ts`). Vercel's CDN honors it.
 */
export function markdownResponse(
  body: string | null | undefined,
  profile: CacheProfile
) {
  const headers = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Cache-Control': cacheControl(profile),
    Vary: 'Accept',
    // The HTML pages are the ones to index
    'X-Robots-Tag': 'noindex',
  }
  if (body) return new Response(body, { headers })
  if (body === null)
    return new Response('Not found\n', { status: 404, headers })
  return new Response('The indexer is unavailable. Try again shortly.\n', {
    status: 503,
    headers: { ...headers, 'Cache-Control': 'no-store' },
  })
}
