import { replaceBigInts } from 'evm-indexer'
import { count, ne } from 'evm-indexer/orm'
import { Hono } from 'hono'
import { type Address, getAddress, parseUnits, zeroAddress } from 'viem'

import { indexer } from '../../indexer.config'
import { cappedMinter } from '../../schema'
import { getPropQuorumReached } from '../utils'
import { getPropStatus } from '../utils'
import { getDelegate, getDelegates } from './handlers'

const app = new Hono()

app.get('/proposals', async (c) => {
  const db = indexer.db
  const governor = c.req.query('governor') as Address | undefined

  let props

  if (governor) {
    props = await db.query.proposal.findMany({
      orderBy: (table, { desc }) => [desc(table.createdAtBlock)],
      where: (cols, { eq }) => eq(cols.governor, governor),
    })
  } else {
    props = await db.query.proposal.findMany({
      orderBy: (table, { desc }) => [desc(table.createdAtBlock)],
    })
  }

  if (!props) {
    return c.json({ error: 'Proposals not found' }, 404)
  }

  const propsWithStatus = props.map((prop) => {
    const status = getPropStatus(prop)
    const quorumReached = getPropQuorumReached(prop)
    return { status, quorumReached, ...prop }
  })

  return c.json(replaceBigInts(propsWithStatus, (v) => String(v)))
})

// TODO: Implement pagination of voters
app.get('/proposals/:proposalId', async (c) => {
  const db = indexer.db
  const proposalId = BigInt(c.req.param('proposalId'))
  const prop = await db.query.proposal.findFirst({
    where: (cols, { eq }) => eq(cols.id, proposalId),
    with: {
      votes: {
        orderBy: (cols, { desc }) => [desc(cols.weight)],
        where: (cols, { gte }) => gte(cols.weight, parseUnits('5000', 18)),
      },
    },
  })

  if (!prop) {
    return c.json({ error: 'Proposal not found' }, 404)
  }

  const status = getPropStatus(prop)
  const quorumReached = getPropQuorumReached(prop)

  const top50Delegates = await db.query.account.findMany({
    limit: 50,
    orderBy: (cols, { desc }) => [desc(cols.votes)],
    where: (cols, { isNotNull }) => isNotNull(cols.votes),
  })

  const didntVote = top50Delegates.filter((delegate) => {
    return !prop.votes.some((vote) => vote.voter === delegate.address)
  })

  const enhancedProposal = replaceBigInts(
    {
      status,
      quorumReached,
      didntVote,
      ...prop,
    },
    (v) => String(v)
  )

  return c.json(enhancedProposal)
})

app.get('/delegates', async (c) => {
  const limit = Math.min(Number(c.req.query('limit')) || 50, 50)
  const offset = Number(c.req.query('offset')) || 0
  const q = c.req.query('q') || ''

  const delegates = await getDelegates({ limit, offset, q })
  return c.json(replaceBigInts(delegates, (v) => String(v)))
})

app.get('/delegates/:address', async (c) => {
  const address = getAddress(c.req.param('address'))
  const delegate = await getDelegate(address)
  if (!delegate) {
    return c.json({ error: 'Delegate not found' }, 404)
  }

  return c.json(replaceBigInts(delegate, (v) => String(v)))
})

// Replaces the `cappedMinters` GraphQL query (same filter, order and limit)
app.get('/minters', async (c) => {
  const db = indexer.db

  const [items, totalCountRows] = await Promise.all([
    db.query.cappedMinter.findMany({
      where: (cols, { ne }) => ne(cols.minter, zeroAddress),
      orderBy: (cols, { desc }) => [desc(cols.createdAt), desc(cols.address)],
      limit: 100,
    }),
    db
      .select({ count: count() })
      .from(cappedMinter)
      .where(ne(cappedMinter.minter, zeroAddress)),
  ])

  return c.json(
    replaceBigInts(
      { totalCount: totalCountRows[0]?.count ?? 0, items },
      (v) => String(v)
    )
  )
})

export default app
