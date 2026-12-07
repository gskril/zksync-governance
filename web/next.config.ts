import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Lifetimes for indexer data (`src/lib/indexer.ts`). `expire` bounds how
  // stale a page can get: Next's default allows a year, so a page nobody had
  // visited for days once showed days-old vote totals to its next visitor.
  cacheLife: {
    /**
     * A pending or active proposal, or the list while one is. Not cached, so
     * a voter sees their vote as soon as the indexer has it.
     */
    none: { stale: 0, revalidate: 0, expire: 0 },
    /** Other data that can still change: delegates, queued proposals */
    live: { stale: 30, revalidate: 60, expire: 300 },
    /** A finished proposal, whose votes and status can't change */
    final: { stale: 300, revalidate: 86_400, expire: 172_800 },
    /**
     * The indexer failed: try again in the background after 10 seconds. An
     * `expire` under 5 minutes would stop pages from prerendering at build
     * while the indexer is down.
     */
    retry: { stale: 30, revalidate: 10, expire: 300 },
  },
}

export default nextConfig
