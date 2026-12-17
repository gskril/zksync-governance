// The indexer API, read on the server. Each function is cached with
// `use cache`, so pages are prerendered with its data and refreshed in the
// background (lifetimes are in `cache.ts`).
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
} from 'indexer/types'
import { getPropStage, getPropStatus } from 'indexer/utils'
import { cacheLife, cacheTag } from 'next/cache'
import { type Address, isAddress } from 'viem'

import { CACHE_LIFE, proposalProfile, proposalsProfile } from './cache'
import { env } from './env'

const TIMEOUT_MS = 3000

export const DELEGATES_PER_PAGE = 50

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
  cacheLife(CACHE_LIFE[proposalsProfile(proposals)])
  return proposals
}

export async function getProposal(id: string) {
  'use cache'
  cacheTag(tags.proposal(id))
  // Proposal ids are uint256s
  if (!/^\d{1,78}$/.test(id)) {
    cacheLife(CACHE_LIFE.static)
    return null
  }

  const proposal = await fetchIndexer<EnhancedProposalWithVotes>(
    `/proposals/${id}`
  )
  // A 404 retries too: it may not be indexed yet
  cacheLife(CACHE_LIFE[proposalProfile(proposal)])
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
  cacheLife(delegates ? CACHE_LIFE.live : CACHE_LIFE.retry)
  return delegates
}

/** A delegate, with the status of each proposal they voted on */
export type Delegate = NonNullable<Awaited<ReturnType<typeof getDelegate>>>

export async function getDelegate(address: Address) {
  'use cache'
  cacheTag(tags.delegate(address))
  if (!isAddress(address)) {
    cacheLife(CACHE_LIFE.static)
    return null
  }

  const delegate = await fetchIndexer<GetDelegateResponse>(
    `/delegates/${address}`
  )
  cacheLife(delegate ? CACHE_LIFE.live : CACHE_LIFE.retry)
  if (!delegate) return delegate

  // Statuses depend on the time, so they're computed in the cached scope
  return {
    ...delegate,
    voteCasts: delegate.voteCasts.map((vote) => ({
      ...vote,
      proposal: {
        ...vote.proposal,
        status: getPropStatus(vote.proposal),
        stage: getPropStage(vote.proposal),
      },
    })),
  }
}

export async function getMinters() {
  'use cache'
  const minters = await fetchIndexer<GetMintersResponse>('/minters')
  cacheLife(minters ? CACHE_LIFE.live : CACHE_LIFE.retry)
  return minters
}
