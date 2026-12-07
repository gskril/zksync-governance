// The indexer API, read on the server. Each function is cached with
// `use cache`, so pages are prerendered with its data and refreshed in the
// background (lifetimes are in `next.config.ts`).
//
// Each returns the data, `null` if the indexer doesn't have it (a 404), or
// `undefined` if the indexer couldn't be reached. Failures are only cached
// for seconds, so an outage, or a build while the indexer is down, can't leave
// pages empty for long.
import type {
  EnhancedProposalSummary,
  EnhancedProposalWithVotes,
  GetDelegateResponse,
  GetDelegatesResponse,
  GetMintersResponse,
  Status,
} from 'indexer/types'
import { getPropStatus } from 'indexer/utils'
import { cacheLife, cacheTag } from 'next/cache'
import { type Address, isAddress } from 'viem'

import { env } from './env'

const TIMEOUT_MS = 3000

export const DELEGATES_PER_PAGE = 50

/** Statuses whose votes are changing, which aren't cached at all */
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

export const tags = {
  proposals: 'proposals',
  delegates: 'delegates',
  proposal: (id: string) => `proposal:${id}`,
  delegate: (address: string) => `delegate:${address.toLowerCase()}`,
}

async function fetchIndexer<T>(path: string): Promise<T | null | undefined> {
  // Skip the indexer's CDN: Next caches these itself, and a CDN copy would
  // add its own staleness, e.g. right after a transaction
  const url = new URL(path, env.INDEXER_URL)
  url.searchParams.set('_', String(Date.now()))
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (res.status === 404) return null
    if (res.ok) return (await res.json()) as T
    console.error(`Indexer responded ${res.status} to ${path}`)
  } catch (error) {
    console.error(`Indexer request to ${path} failed`, error)
  }
}

export async function getProposals() {
  'use cache'
  cacheTag(tags.proposals)
  const proposals = await fetchIndexer<EnhancedProposalSummary[]>('/proposals')
  // Even while a proposal is voting: a proposal's own page is never stale
  if (proposals) cacheLife('live')
  else cacheLife('retry')
  return proposals
}

export async function getProposal(id: string) {
  'use cache'
  cacheTag(tags.proposal(id))
  // Proposal ids are uint256s
  if (!/^\d{1,78}$/.test(id)) {
    cacheLife('max')
    return null
  }

  const proposal = await fetchIndexer<EnhancedProposalWithVotes>(
    `/proposals/${id}`
  )
  // It may not be indexed yet
  if (!proposal) cacheLife('retry')
  else if (isFinal(proposal)) cacheLife('final')
  else if (VOTING.includes(proposal.status)) cacheLife('none')
  else cacheLife('live')
  return proposal
}

export async function getDelegates(page: number, q?: string) {
  'use cache'
  cacheTag(tags.delegates)
  const query = new URLSearchParams({
    offset: String((page - 1) * DELEGATES_PER_PAGE),
    limit: String(DELEGATES_PER_PAGE),
  })
  if (q) query.set('q', q)
  const delegates = await fetchIndexer<GetDelegatesResponse>(
    `/delegates?${query}`
  )
  if (delegates) cacheLife('live')
  else cacheLife('retry')
  return delegates
}

export async function getDelegate(address: Address) {
  'use cache'
  cacheTag(tags.delegate(address))
  if (!isAddress(address)) {
    cacheLife('max')
    return null
  }

  const delegate = await fetchIndexer<GetDelegateResponse>(
    `/delegates/${address}`
  )
  if (delegate) cacheLife('live')
  else cacheLife('retry')
  if (!delegate) return delegate

  // Statuses depend on the time, so they're computed in the cached scope
  return {
    ...delegate,
    voteCasts: delegate.voteCasts.map((vote) => ({
      ...vote,
      proposal: { ...vote.proposal, status: getPropStatus(vote.proposal) },
    })),
  }
}

export async function getMinters() {
  'use cache'
  const minters = await fetchIndexer<GetMintersResponse>('/minters')
  if (minters) cacheLife('live')
  else cacheLife('retry')
  return minters
}
