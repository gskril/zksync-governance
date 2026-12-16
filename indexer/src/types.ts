import type { Row } from '@gregskril/evm-indexer/schema'

import type { schema } from './schema'

export type Status =
  | 'pending'
  | 'active'
  | 'canceled'
  | 'defeated'
  | 'succeeded'
  | 'queued'
  | 'executed'
  | 'expired'
  /** An optimistic proposal (a ZIP) that delegates or the ZKsync Foundation vetoed */
  | 'vetoed'

/**
 * An optimistic proposal's (a ZIP's) stage: the council's vote, then the veto period once the council
 * forwards it. `pending`, `active` and `succeeded` apply to the stage. `null` for other proposals.
 */
export type Stage = 'council' | 'veto' | null

/** JSON responses carry bigints as strings. */
export type ReplaceBigInts<T> = T extends bigint
  ? string
  : T extends readonly (infer U)[]
    ? ReplaceBigInts<U>[]
    : T extends object
      ? { [K in keyof T]: ReplaceBigInts<T[K]> }
      : T

type Proposal = Row<typeof schema.proposal>

/**
 * Proposal columns only the proposal page needs. List responses (`/proposals`, the proposals in
 * `/delegates/:address`) leave them out: the calldata and descriptions are ~95% of their size.
 */
export const PROPOSAL_DETAIL_COLUMNS = [
  'description',
  'calldatas',
  'targets',
  'values',
  'signatures',
] as const
export type ProposalSummary = Omit<
  Proposal,
  (typeof PROPOSAL_DETAIL_COLUMNS)[number]
>
type VoteCast = Row<typeof schema.voteCastEvent>
type Account = Row<typeof schema.account>
type CappedMinter = Row<typeof schema.cappedMinter>

/** A proposal as `/proposals` returns it. */
export type EnhancedProposalSummary = ReplaceBigInts<ProposalSummary> & {
  status: Status
  stage: Stage
  quorumReached: boolean
}

/** A full proposal, as `/proposals/:id` returns it. */
export type EnhancedProposal = ReplaceBigInts<Proposal> & {
  status: Status
  stage: Stage
  quorumReached: boolean
}

export type EnhancedProposalWithVotes = EnhancedProposal & {
  /** Delegates' votes of at least 5,000 ZK. On an optimistic proposal (a ZIP), their vetoes. */
  votes: ReplaceBigInts<VoteCast>[]
  /** The top 50 delegates with no vote in `votes` */
  didntVote: ReplaceBigInts<Account>[]
  /** On an optimistic proposal, the council members' votes (in seats). Empty for others. */
  councilVotes: ReplaceBigInts<VoteCast>[]
  /** Supermajority Governor proposals to override a veto of this one */
  overrides: Pick<EnhancedProposalSummary, 'id' | 'title' | 'status'>[]
}

export type GetDelegatesResponse = (ReplaceBigInts<Account> & {
  voteCasts: (ReplaceBigInts<VoteCast> | { proposalId: string; support: -1 })[]
})[]

export type GetDelegateResponse = ReplaceBigInts<Account> & {
  voteCasts: (ReplaceBigInts<VoteCast> & {
    proposal: ReplaceBigInts<ProposalSummary>
  })[]
}

export type Minter = ReplaceBigInts<CappedMinter>
export type GetMintersResponse = Minter[]
