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
  | 'vetoed'

/** A ZIP's stage, which `pending`, `active` and `succeeded` refer to */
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
  /** On a ZIP, vetoes */
  votes: ReplaceBigInts<VoteCast>[]
  didntVote: ReplaceBigInts<Account>[]
  councilVotes: ReplaceBigInts<VoteCast>[]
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
