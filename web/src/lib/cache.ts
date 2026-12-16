// How long indexer data is cached: by Next (`cacheLife` in `indexer.ts`) and
// by Vercel's CDN, for the markdown routes that set their own headers.
// `expire` bounds how stale anything can get. Next's default allows a year,
// so a page nobody had visited for days once showed days-old vote totals.
import type { Status } from 'indexer/types'

export const CACHE_LIFE = {
  /** A pending or active proposal. Not cached, so voters see their votes. */
  none: { stale: 0, revalidate: 0, expire: 0 },
  /** Other data that can still change: the list, delegates, queued proposals */
  live: { stale: 30, revalidate: 60, expire: 300 },
  /** A finished proposal, whose votes and status can't change */
  final: { stale: 300, revalidate: 86_400, expire: 172_800 },
  /**
   * The indexer failed: try again in the background after 10 seconds. An
   * `expire` under 5 minutes would stop pages from prerendering at build
   * while the indexer is down.
   */
  retry: { stale: 30, revalidate: 10, expire: 300 },
  /** ENS names, which rarely change */
  name: { stale: 300, revalidate: 3_600, expire: 86_400 },
  /** Doesn't depend on the indexer, like an invalid proposal id */
  static: { stale: 300, revalidate: 86_400 * 30, expire: 86_400 * 365 },
} as const

export type CacheProfile = keyof typeof CACHE_LIFE

/** Statuses whose votes are changing */
const VOTING: Status[] = ['pending', 'active']

/**
 * Whether a proposal's votes and status can't change. `defeated` only counts
 * an hour after voting ends: until then, late votes may still be indexing.
 */
function isFinal(p: { status: Status; endTimestamp: string }) {
  if (p.status === 'defeated') {
    return Number(p.endTimestamp) < Date.now() / 1000 - 3600
  }
  return p.status === 'executed' || p.status === 'canceled'
}

/**
 * For one proposal, `null` if not found (it may not be indexed yet), or
 * `undefined` if the indexer failed. A pending or active proposal isn't
 * cached, so a voter sees their vote right away.
 */
export function proposalProfile(
  proposal:
    | {
        status: Status
        endTimestamp: string
        vetoEndTimestamp?: string | null
      }
    | null
    | undefined
): CacheProfile {
  if (!proposal) return 'retry'
  if (isFinal(proposal)) return 'final'
  if (VOTING.includes(proposal.status)) return 'none'
  if (isVetoSettling(proposal)) return 'none'
  return 'live'
}

/**
 * Right after a ZIP's veto period ends, a veto in its last blocks may still be
 * indexing, and may have extended the period. Until 10 minutes after the
 * deadline, it's treated as still taking votes.
 */
function isVetoSettling(p: { vetoEndTimestamp?: string | null }) {
  if (p.vetoEndTimestamp == null) return false
  return Date.now() / 1000 < Number(p.vetoEndTimestamp) + 600
}

/**
 * For the proposal list: 60 seconds even while a proposal is voting. Each
 * proposal's own page is the one that's never stale.
 */
export function proposalsProfile(proposals: unknown[] | null | undefined) {
  return proposals ? 'live' : 'retry'
}

/** The `Cache-Control` header for a response that uses a profile */
export function cacheControl(profile: CacheProfile) {
  const { revalidate, expire } = CACHE_LIFE[profile]
  if (revalidate === 0) return 'no-store'
  return `public, max-age=0, s-maxage=${revalidate}, stale-while-revalidate=${expire - revalidate}`
}
