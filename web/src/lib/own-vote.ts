// A vote shown on the proposal page as soon as its transaction confirms,
// before the indexer has it
import type { EnhancedProposalWithVotes } from 'indexer/types'
import { ZkTokenGovernor } from 'shared/contracts'
import { type Log, isAddressEqual, parseEventLogs } from 'viem'

type Proposal = EnhancedProposalWithVotes
type Vote = Proposal['votes'][number]

export type OwnVote = Pick<
  Vote,
  'voter' | 'support' | 'weight' | 'reason' | 'transaction'
> & {
  /** The proposal's totals when the vote was cast (`totalsKey`) */
  before: string
}

const TOTALS = ['againstVotes', 'forVotes', 'abstainVotes'] as const

type Totals = Pick<Proposal, (typeof TOTALS)[number]>

/** Changes once the page has newer data from the indexer */
const totalsKey = (p: Totals) => TOTALS.map((total) => p[total]).join(':')

/**
 * The vote as the governor recorded it, from the `VoteCast` log in the
 * receipt. Not the form or the wallet's voting power, which can differ.
 */
export function ownVoteFromReceipt(
  logs: Log[],
  proposal: Totals & Pick<Proposal, 'governor' | 'id'>
): OwnVote | undefined {
  const event = parseEventLogs({
    abi: ZkTokenGovernor.abi,
    eventName: 'VoteCast',
    logs,
  }).find(
    (log) =>
      isAddressEqual(log.address, proposal.governor) &&
      log.args.proposalId === BigInt(proposal.id)
  )
  if (!event) return

  return {
    voter: event.args.voter.toLowerCase() as Vote['voter'],
    support: event.args.support,
    weight: event.args.weight.toString(),
    reason: event.args.reason,
    transaction: event.transactionHash,
    before: totalsKey(proposal),
  }
}

/**
 * The proposal with the own vote counted. Stops as soon as the totals change
 * from when the vote was cast, which means the page has data from after the
 * vote: the indexer only returns votes over 5,000 ZK, so waiting for the vote
 * to appear in the list would count small votes twice.
 */
export function withOwnVote(proposal: Proposal, vote?: OwnVote): Proposal {
  if (!vote || totalsKey(proposal) !== vote.before) return proposal

  const total = TOTALS[vote.support]
  if (!total) return proposal
  return {
    ...proposal,
    [total]: (BigInt(proposal[total]) + BigInt(vote.weight)).toString(),
    votes: [
      {
        ...vote,
        id: vote.transaction,
        proposalId: proposal.id,
        proposalStartTimestamp: proposal.startTimestamp,
        timestamp: '0',
      },
      ...proposal.votes.filter((v) => v.voter.toLowerCase() !== vote.voter),
    ],
    didntVote: proposal.didntVote.filter(
      (account) => account.address.toLowerCase() !== vote.voter
    ),
  }
}
