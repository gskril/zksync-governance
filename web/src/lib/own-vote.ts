// A vote shown on the proposal page as soon as its transaction confirms,
// before the indexer has it
import type { EnhancedProposalWithVotes } from 'indexer/types'
import {
  ZkProtocolUpgradeVetoGovernor,
  ZkTokenGovernor,
} from 'shared/contracts'
import { type Address, type Log, isAddressEqual, parseEventLogs } from 'viem'

type Proposal = EnhancedProposalWithVotes
type Vote = Proposal['votes'][number]

export type OwnVote = Pick<
  Vote,
  'voter' | 'support' | 'weight' | 'reason' | 'transaction' | 'governor'
>

/**
 * The vote, and whether the page's data already has it. `indexedAfter` is the
 * proposal data the page showed when the indexer reached the vote's block:
 * any data the page gets after that was read from the indexer later (server
 * reads skip its CDN), so it includes the vote.
 */
export type OwnVoteState = { vote: OwnVote; indexedAfter?: object }

const TOTALS = ['againstVotes', 'forVotes', 'abstainVotes'] as const

/**
 * The vote as the governor recorded it, from the `VoteCast` log in the
 * receipt. Not the form or the wallet's voting power, which can differ.
 * Created when the receipt arrives, from data the page loaded before it, so
 * that data can't already count the vote.
 */
export function ownVoteFromReceipt(
  logs: Log[],
  proposal: Pick<Proposal, 'id'>,
  /** The governor voted on: a ZIP's council and veto votes share its id */
  governor: Address
): OwnVote | undefined {
  // Every governor's `VoteCast` has the same signature
  const event = parseEventLogs({
    abi: ZkTokenGovernor.abi,
    eventName: 'VoteCast',
    logs,
  }).find(
    (log) =>
      isAddressEqual(log.address, governor) &&
      log.args.proposalId === BigInt(proposal.id)
  )
  if (!event) return

  return {
    governor: event.address.toLowerCase() as Vote['governor'],
    voter: event.args.voter.toLowerCase() as Vote['voter'],
    support: event.args.support,
    weight: event.args.weight.toString(),
    reason: event.args.reason,
    transaction: event.transactionHash,
  }
}

/**
 * The proposal with the own vote counted, until the page has data from after
 * the indexer had it. If the indexer never caught up (the wait timed out),
 * the vote stays counted: no data the page gets can include it yet.
 */
export function withOwnVote(
  proposal: Proposal,
  state: OwnVoteState | undefined
): Proposal {
  if (!state) return proposal
  if (state.indexedAfter && state.indexedAfter !== proposal) return proposal

  const { vote } = state
  const row = {
    ...vote,
    id: vote.transaction,
    proposalId: proposal.id,
    proposalStartTimestamp: proposal.startTimestamp,
    timestamp: '0',
  }

  // A council member's vote on a ZIP
  if (proposal.optimistic && isAddressEqual(vote.governor, proposal.governor)) {
    const total = TOTALS[vote.support]
    if (!total) return proposal
    return {
      ...proposal,
      [total]: (BigInt(proposal[total]) + BigInt(vote.weight)).toString(),
      councilVotes: [...proposal.councilVotes, row],
    }
  }

  const didntVote = proposal.didntVote.filter(
    (account) => account.address.toLowerCase() !== vote.voter
  )

  // A delegate's veto of a ZIP
  if (isAddressEqual(vote.governor, ZkProtocolUpgradeVetoGovernor.address)) {
    const vetoVotes = BigInt(proposal.vetoVotes ?? 0) + BigInt(vote.weight)
    return {
      ...proposal,
      vetoVotes: vetoVotes.toString(),
      votes: [row, ...proposal.votes],
      didntVote,
    }
  }

  const total = TOTALS[vote.support]
  if (!total) return proposal
  return {
    ...proposal,
    [total]: (BigInt(proposal[total]) + BigInt(vote.weight)).toString(),
    votes: [row, ...proposal.votes],
    didntVote,
  }
}
