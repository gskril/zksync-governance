import { delegateNames } from 'shared'
import { ZkProtocolUpgradeCouncilGovernor } from 'shared/contracts'
import { type Address, createPublicClient, http, isAddress } from 'viem'
import { mainnet } from 'viem/chains'

import { indexer } from '../indexer'
import { schema } from '../schema'
import { PROPOSAL_DETAIL_COLUMNS, type ProposalSummary } from '../types'

/** Every proposal column except the detail-only ones. */
export const proposalSummaryColumns = Object.keys(
  schema.proposal.columns
).filter(
  (c) => !(PROPOSAL_DETAIL_COLUMNS as readonly string[]).includes(c)
) as (keyof ProposalSummary)[]

const ens = createPublicClient({
  chain: mainnet,
  transport: http(process.env.ETH_RPC_URL),
})

type GetDelegatesParams = {
  limit: number
  offset: number
  q?: string
}

/** Hex columns are stored lowercase. */
const lower = (a: string) => a.toLowerCase() as Address

async function resolveQuery(q: string): Promise<Address | undefined> {
  if (isAddress(q)) return lower(q)

  if (q.includes('.') && q.length > 3) {
    // ENS lookup
    const address = await ens.getEnsAddress({ name: q })
    return address ? lower(address) : undefined
  }

  // Manual name lookup
  const manualName = Object.entries(delegateNames).find(
    ([, name]) => name.toLowerCase() === q.toLowerCase()
  )
  return manualName ? lower(manualName[0]) : undefined
}

export async function getDelegates({ limit, offset, q }: GetDelegatesParams) {
  const now = BigInt(Math.floor(Date.now() / 1000))

  // Delegates vote on every proposal but optimistic ones (ZIPs), which pass unless they veto them, so
  // not vetoing one isn't a missed vote
  const latest5Proposals = await indexer.db
    .selectFrom('proposal')
    .select('id')
    .where('optimistic', '=', false)
    .where('startTimestamp', '<=', now)
    .orderBy('createdAtBlock', 'desc')
    .limit(5)
    .execute()

  const latest5ProposalIds = latest5Proposals.map((proposal) => proposal.id)

  let accounts = indexer.db
    .selectFrom('account')
    .selectAll()
    .orderBy('votes', 'desc')
    .orderBy('address') // ties (equal votes) in a stable order, so pages don't overlap
    .limit(limit)
    .offset(offset)

  if (q) {
    const address = await resolveQuery(q)
    if (!address) return []
    accounts = accounts.where('address', '=', address)
  } else {
    accounts = accounts.where('votes', 'is not', null)
  }

  const delegates = await accounts.execute()

  const votes =
    latest5ProposalIds.length && delegates.length
      ? await indexer.db
          .selectFrom('voteCastEvent')
          .selectAll()
          .where('proposalId', 'in', latest5ProposalIds)
          .where(
            'voter',
            'in',
            delegates.map((delegate) => delegate.address)
          )
          .execute()
      : []

  // Fill in a vote with support -1 for each of the latest 5 proposals the delegate missed
  return delegates.map((delegate) => {
    const voteCasts = latest5ProposalIds.map(
      (proposalId) =>
        votes.find(
          (vote) =>
            vote.voter === delegate.address && vote.proposalId === proposalId
        ) ?? { proposalId, support: -1 as const }
    )
    return { ...delegate, voteCasts }
  })
}

export async function getDelegate(address: Address) {
  const delegate = await indexer.db
    .selectFrom('account')
    .selectAll()
    .where('address', '=', lower(address))
    .executeTakeFirst()

  if (!delegate) {
    return null
  }

  // Votes and vetoes, but not council votes: a council seat isn't a delegate's voting power
  const votes = await indexer.db
    .selectFrom('voteCastEvent')
    .selectAll()
    .where('voter', '=', delegate.address)
    .where('governor', '!=', lower(ZkProtocolUpgradeCouncilGovernor.address))
    .orderBy('proposalStartTimestamp', 'desc')
    .execute()

  const proposals = votes.length
    ? await indexer.db
        .selectFrom('proposal')
        .select(proposalSummaryColumns)
        .where(
          'id',
          'in',
          votes.map((vote) => vote.proposalId)
        )
        .execute()
    : []

  // Every vote has its proposal (VoteCast can't precede ProposalCreated on the same governor).
  const voteCasts = votes.flatMap((vote) => {
    const proposal = proposals.find((p) => p.id === vote.proposalId)
    return proposal ? [{ ...vote, proposal }] : []
  })

  return { ...delegate, voteCasts }
}
