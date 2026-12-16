// Handlers shared by the governors, which emit the same `ProposalCreated` and `VoteCast` events
import type { Db } from '@gregskril/evm-indexer'
import { type Hex, keccak256, toHex } from 'viem'

import type { schema } from './schema'
import { getSummary, getTitle, removeTitle } from './utils'

type ProposalCreated = {
  block: { number: bigint; timestamp: bigint }
  transaction: { hash: Hex }
  log: { address: Hex }
  args: {
    proposalId: bigint
    proposer: Hex
    targets: readonly Hex[]
    values: readonly bigint[]
    signatures: readonly string[]
    calldatas: readonly Hex[]
    voteStart: bigint
    voteEnd: bigint
    description: string
  }
}

/** Inserts a proposal, with no votes yet */
export async function createProposal(
  event: ProposalCreated,
  db: Db<typeof schema>,
  extra: {
    quorum: bigint
    optimistic: boolean
    overridesProposalId?: bigint | null
  }
) {
  const { args } = event
  // Ids hash the actions and description, not the governor. If a council member resubmits an old
  // Protocol Governor proposal word for word, the newer proposal replaces it rather than halting
  // the indexer on a duplicate key.
  if (await db.find('proposal', { id: args.proposalId })) {
    console.warn(
      `Proposal ${args.proposalId} on ${event.log.address} replaces an earlier one with the same id`
    )
    await db.delete('proposal', { id: args.proposalId })
  }
  await db.insert('proposal', {
    id: args.proposalId,
    title: getTitle(args.description),
    createdAtBlock: event.block.number,
    createdAtTimestamp: event.block.timestamp,
    forVotes: 0n,
    againstVotes: 0n,
    abstainVotes: 0n,
    createTransaction: event.transaction.hash,
    descriptionHash: keccak256(toHex(args.description)),
    summary: getSummary(args.description),
    startTimestamp: args.voteStart,
    endTimestamp: args.voteEnd,
    governor: event.log.address,
    proposer: args.proposer,
    targets: args.targets,
    values: args.values.map((v) => String(v)),
    signatures: args.signatures,
    calldatas: args.calldatas,
    description: removeTitle(args.description),
    ...extra,
  })
}

/** A `VoteCast` event, which every governor emits with the same arguments */
type VoteCast = {
  id: string
  block: { timestamp: bigint }
  transaction: { hash: Hex }
  log: { address: Hex }
  args: {
    voter: Hex
    proposalId: bigint
    support: number
    weight: bigint
    reason: string
  }
}

// 0 = against, 1 = for, 2 = abstain
const TOTALS = ['againstVotes', 'forVotes', 'abstainVotes'] as const

/**
 * Records a vote and adds it to the proposal's totals: `votes` for a vote on a standard governor or the
 * Council Governor, `veto` for a veto on the Veto Governor (which only takes votes against).
 */
export async function recordVote(
  event: VoteCast,
  db: Db<typeof schema>,
  tally: 'votes' | 'veto'
) {
  const { args } = event
  const proposal = await db.find('proposal', { id: args.proposalId })

  await db.insert('voteCastEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    transaction: event.transaction.hash,
    governor: event.log.address,
    voter: args.voter,
    proposalId: args.proposalId,
    proposalStartTimestamp:
      (tally === 'veto' ? proposal?.vetoStartTimestamp : null) ??
      proposal?.startTimestamp ??
      0n,
    support: args.support,
    weight: args.weight,
    reason: args.reason,
  })

  if (tally === 'veto') {
    await db.update('proposal', { id: args.proposalId }, (row) => ({
      vetoVotes: (row.vetoVotes ?? 0n) + args.weight,
    }))
    return
  }

  const column = TOTALS[args.support]
  if (column) {
    await db.update('proposal', { id: args.proposalId }, (row) => ({
      [column]: row[column] + args.weight,
    }))
  }
}
