import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { isAddress, parseUnits, zeroAddress } from 'viem'

import { indexer } from '../indexer'
import type {
  EnhancedProposalSummary,
  EnhancedProposalWithVotes,
  GetDelegateResponse,
  GetDelegatesResponse,
  GetMintersResponse,
} from '../types'
import { getPropQuorumReached, getPropStatus, toJson } from '../utils'
import { getDelegate, getDelegates, proposalSummaryColumns } from './handlers'

export const app = new Hono()

app.use('*', cors())

// /health, /ready and /status come from the indexer.
for (const path of ['/health', '/ready', '/status']) {
  app.get(path, async (c) => (await indexer.fetch(c.req.raw))!)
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
      quorumReached: getPropQuorumReached(prop),
      ...prop,
    })
  )

  return c.json(body)
})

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

  const votes = await indexer.db
    .selectFrom('voteCastEvent')
    .selectAll()
    .where('proposalId', '=', proposalId)
    .where('weight', '>=', parseUnits('5000', 18))
    .orderBy('weight', 'desc')
    .execute()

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
    quorumReached: getPropQuorumReached(prop),
    didntVote,
    ...prop,
    votes,
  })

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
