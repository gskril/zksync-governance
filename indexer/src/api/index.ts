import { Hono } from 'hono'
import { cors } from 'hono/cors'
import {
  ZkProtocolUpgradeCouncilGovernor,
  ZkProtocolUpgradeVetoGovernor,
} from 'shared/contracts'
import { type Hex, isAddress, parseUnits, zeroAddress } from 'viem'

import { indexer } from '../indexer'
import type {
  EnhancedProposalSummary,
  EnhancedProposalWithVotes,
  GetDelegateResponse,
  GetDelegatesResponse,
  GetMintersResponse,
  Status,
} from '../types'
import {
  getPropQuorumReached,
  getPropStage,
  getPropStatus,
  toJson,
} from '../utils'
import { getDelegate, getDelegates, proposalSummaryColumns } from './handlers'

/**
 * Responses are the same for everyone, so Railway's CDN can serve them from the edge (enable it on
 * the service). Browsers always revalidate: the web app keeps its own cache.
 */
export const CACHE = {
  /**
   * New votes show up within ~10 s. Stale data beats an error while the indexer restarts. No
   * `stale-while-revalidate`: browsers honor it too, and would show pre-vote totals for a minute.
   */
  data: 'public, max-age=0, s-maxage=10, stale-if-error=600',
  /** A proposal whose votes and status can't change any more */
  final: 'public, max-age=0, s-maxage=3600, stale-if-error=86400',
  /** A bad request, or something that doesn't exist yet but might be created soon */
  missing: 'public, max-age=0, s-maxage=10',
  /** Health checks, the syncing 503 and errors must always reach the origin */
  none: 'no-store',
} as const

/** Proposals in these states take votes now, or will soon (`pending` turns `active` on a timer). */
const VOTING: Status[] = ['pending', 'active']

/**
 * `defeated` comes from the clock and the indexed totals, so right after the deadline a proposal can
 * look defeated while its last votes are still being indexed. Wait this long before trusting it.
 */
const DEFEAT_SETTLE_SECONDS = 60 * 60

/**
 * A voter should see their vote as soon as the indexer has it, so a proposal taking votes is never
 * cached. Finished ones can't change. Others refresh every 10 s: they can still be queued or executed.
 */
function proposalCache(prop: {
  status: Status
  endTimestamp: string
  vetoEndTimestamp: string | null
}) {
  if (VOTING.includes(prop.status)) return CACHE.none
  if (isVetoSettling(prop)) return CACHE.none
  if (prop.status === 'executed' || prop.status === 'canceled')
    return CACHE.final
  if (prop.status === 'defeated') {
    const settledAt = Number(prop.endTimestamp) + DEFEAT_SETTLE_SECONDS
    if (Date.now() / 1000 > settledAt) return CACHE.final
  }
  return CACHE.data
}

/**
 * Right after a ZIP's veto period ends, a veto in its last blocks may still be indexing, and may have
 * extended the period. Until this long after the deadline, its page is treated as still taking votes.
 */
const VETO_SETTLE_SECONDS = 10 * 60

function isVetoSettling(prop: { vetoEndTimestamp: string | null }) {
  if (prop.vetoEndTimestamp == null) return false
  return Date.now() / 1000 < Number(prop.vetoEndTimestamp) + VETO_SETTLE_SECONDS
}

function cacheFor(status: number) {
  if (status >= 200 && status < 300) return CACHE.data
  if (status === 400 || status === 404) return CACHE.missing
  return CACHE.none
}

export const app = new Hono()

// The web app calls the API from the browser. No cookies or auth are involved, so any origin will
// do, and a wildcard keeps responses cacheable without `Vary: Origin`.
app.use('*', cors({ origin: '*', allowMethods: ['GET', 'HEAD', 'OPTIONS'] }))

// Every response gets a Cache-Control from its status, unless its route set one.
app.use('*', async (c, next) => {
  await next()
  if (!c.res.headers.has('Cache-Control')) {
    c.res.headers.set('Cache-Control', cacheFor(c.res.status))
  }
})

app.onError((error, c) => {
  console.error(error)
  return c.json({ error: 'Internal server error' }, 500)
})

app.notFound((c) => c.json({ error: 'Not found' }, 404))

// /health, /ready and /status come from the indexer.
for (const path of ['/health', '/ready', '/status']) {
  app.get(path, async (c) => {
    const res = (await indexer.fetch(c.req.raw))!
    const headers = new Headers(res.headers)
    headers.set('Cache-Control', CACHE.none)
    return new Response(res.body, { status: res.status, headers })
  })
}

// The views exist once the first build has caught up to the chain head.
app.use('*', async (c, next) => {
  if (!indexer.status().liveBuild) {
    return c.json({ error: 'Indexer is still syncing' }, 503)
  }
  await next()
})

app.get('/proposals', async (c) => {
  const governor = c.req.query('governor')

  let query = indexer.db
    .selectFrom('proposal')
    .select(proposalSummaryColumns)
    .orderBy('createdAtBlock', 'desc')

  if (governor) {
    if (!isAddress(governor)) {
      return c.json({ error: 'Invalid governor address' }, 400)
    }
    query = query.where(
      'governor',
      '=',
      governor.toLowerCase() as `0x${string}`
    )
  }

  const props = await query.execute()

  const body: EnhancedProposalSummary[] = props.map((prop) =>
    toJson({
      status: getPropStatus(prop),
      stage: getPropStage(prop),
      quorumReached: getPropQuorumReached(prop),
      ...prop,
    })
  )

  return c.json(body)
})

/** Hex columns are stored lowercase */
const lower = (address: string) => address.toLowerCase() as Hex

// TODO: Implement pagination of voters
app.get('/proposals/:proposalId', async (c) => {
  let proposalId: bigint
  try {
    proposalId = BigInt(c.req.param('proposalId'))
  } catch {
    return c.json({ error: 'Invalid proposal id' }, 400)
  }

  const prop = await indexer.db
    .selectFrom('proposal')
    .selectAll()
    .where('id', '=', proposalId)
    .executeTakeFirst()

  if (!prop) {
    return c.json({ error: 'Proposal not found' }, 404)
  }

  // An optimistic proposal's (a ZIP's) council and veto votes share its id. Delegates veto it on the
  // Veto Governor.
  const votes = await indexer.db
    .selectFrom('voteCastEvent')
    .selectAll()
    .where('proposalId', '=', proposalId)
    .where(
      'governor',
      '=',
      prop.optimistic
        ? lower(ZkProtocolUpgradeVetoGovernor.address)
        : prop.governor
    )
    .where('weight', '>=', parseUnits('5000', 18))
    .orderBy('weight', 'desc')
    .execute()

  // Each member has one seat, so every vote counts
  const councilVotes = prop.optimistic
    ? await indexer.db
        .selectFrom('voteCastEvent')
        .selectAll()
        .where('proposalId', '=', proposalId)
        .where('governor', '=', lower(ZkProtocolUpgradeCouncilGovernor.address))
        .orderBy('timestamp')
        .execute()
    : []

  const overrides = prop.optimistic
    ? await indexer.db
        .selectFrom('proposal')
        .select(proposalSummaryColumns)
        .where('overridesProposalId', '=', proposalId)
        .orderBy('createdAtBlock', 'desc')
        .execute()
    : []

  const top50Delegates = await indexer.db
    .selectFrom('account')
    .selectAll()
    .where('votes', 'is not', null)
    .orderBy('votes', 'desc')
    .orderBy('address')
    .limit(50)
    .execute()

  const didntVote = top50Delegates.filter(
    (delegate) => !votes.some((vote) => vote.voter === delegate.address)
  )

  const body: EnhancedProposalWithVotes = toJson({
    status: getPropStatus(prop),
    stage: getPropStage(prop),
    quorumReached: getPropQuorumReached(prop),
    didntVote,
    ...prop,
    votes,
    councilVotes,
    overrides: overrides.map((o) => ({
      id: o.id,
      title: o.title,
      status: getPropStatus(o),
    })),
  })

  c.header('Cache-Control', proposalCache(body))

  return c.json(body)
})

app.get('/delegates', async (c) => {
  const limit = Math.min(Number(c.req.query('limit')) || 50, 50)
  const offset = Math.max(Number(c.req.query('offset')) || 0, 0)
  const q = c.req.query('q') || ''

  const body: GetDelegatesResponse = toJson(
    await getDelegates({ limit, offset, q })
  )
  return c.json(body)
})

app.get('/delegates/:address', async (c) => {
  const address = c.req.param('address')
  if (!isAddress(address)) {
    return c.json({ error: 'Invalid address' }, 400)
  }

  const delegate = await getDelegate(address)
  if (!delegate) {
    return c.json({ error: 'Delegate not found' }, 404)
  }

  const body: GetDelegateResponse = toJson(delegate)
  return c.json(body)
})

// Capped minters with a minter set, newest first.
app.get('/minters', async (c) => {
  const minters = await indexer.db
    .selectFrom('cappedMinter')
    .selectAll()
    .where('minter', '!=', zeroAddress)
    .orderBy('createdAt', 'desc')
    .limit(100)
    .execute()

  const body: GetMintersResponse = toJson(minters)
  return c.json(body)
})
