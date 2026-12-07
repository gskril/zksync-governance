import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'
import { getProposals } from '@/lib/indexer'

// Every page worth indexing. Cached like the proposal list; if the indexer is
// down, it lists the fixed pages and tries again 10 seconds later.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const proposals = (await getProposals()) ?? []
  const pages = ['/', '/delegates', '/minters'].map((path) => ({
    url: new URL(path, env.BASE_URL).toString(),
  }))

  return [
    ...pages,
    ...proposals.map((p) => ({
      url: new URL(`/proposal/${p.id}`, env.BASE_URL).toString(),
      lastModified: new Date(
        Number(
          p.executedAtTimestamp ??
            p.canceledAtTimestamp ??
            p.queuedAtTimestamp ??
            p.createdAtTimestamp
        ) * 1000
      ),
    })),
  ]
}
