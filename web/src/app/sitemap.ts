import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'
import { getProposals } from '@/lib/indexer'

// Every page worth indexing. Cached like the proposal list (60 seconds); if
// the indexer is down, it lists the fixed pages and tries again 10 seconds
// later. No `lastModified`: the indexer has no time a proposal last changed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const proposals = (await getProposals()) ?? []
  const paths = [
    '/',
    '/delegates',
    '/minters',
    ...proposals.map((p) => `/proposal/${p.id}`),
  ]
  return paths.map((path) => ({ url: new URL(path, env.BASE_URL).toString() }))
}
