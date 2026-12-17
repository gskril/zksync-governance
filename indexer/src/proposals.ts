import type { Db, EventArgs, IndexedEvent } from '@gregskril/evm-indexer'
import { ZkTokenGovernor } from 'shared/contracts'
import { keccak256, toHex } from 'viem'

import type { schema } from './schema'
import { getSummary, getTitle, removeTitle } from './utils'

// Every governor emits these with the same arguments
type GovernorEvent<E extends string> = IndexedEvent<
  EventArgs<typeof ZkTokenGovernor.abi, E>
>

export async function createProposal(
  event: GovernorEvent<'ProposalCreated'>,
  db: Db<typeof schema>,
  extra: {
    quorum: bigint
    optimistic: boolean
    overridesProposalId?: bigint | null
  }
) {
  const { args } = event
  // Ids don't include the governor. A word-for-word resubmission on another
  // governor replaces the old proposal instead of halting on a duplicate key.
  if (await db.delete('proposal', { id: args.proposalId })) {
    console.warn(`Proposal ${args.proposalId} replaced an earlier one`)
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
    values: args.values.map(String),
    signatures: args.signatures,
    calldatas: args.calldatas,
    description: removeTitle(args.description),
    ...extra,
  })
}

const TOTALS = ['againstVotes', 'forVotes', 'abstainVotes'] as const

/** `veto` adds to a ZIP's veto votes, `votes` to the for/against/abstain totals */
export async function recordVote(
  event: GovernorEvent<'VoteCast'>,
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
      (tally === 'veto' && proposal?.vetoStartTimestamp) ||
      proposal?.startTimestamp ||
      0n,
    support: args.support,
    weight: args.weight,
    reason: args.reason,
  })

  const column = tally === 'veto' ? 'vetoVotes' : TOTALS[args.support]
  if (column) {
    await db.update('proposal', { id: args.proposalId }, (row) => ({
      [column]: (row[column] ?? 0n) + args.weight,
    }))
  }
}
