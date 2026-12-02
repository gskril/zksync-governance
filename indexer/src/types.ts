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

/** JSON responses carry bigints as strings. */
export type ReplaceBigInts<T> = T extends bigint
  ? string
  : T extends readonly (infer U)[]
    ? ReplaceBigInts<U>[]
    : T extends object
      ? { [K in keyof T]: ReplaceBigInts<T[K]> }
      : T

type Proposal = Row<typeof schema.proposal>
type VoteCast = Row<typeof schema.voteCastEvent>
type Account = Row<typeof schema.account>
type CappedMinter = Row<typeof schema.cappedMinter>

export type EnhancedProposal = ReplaceBigInts<Proposal> & {
  status: Status
  quorumReached: boolean
}

export type EnhancedProposalWithVotes = EnhancedProposal & {
  votes: ReplaceBigInts<VoteCast>[]
  didntVote: ReplaceBigInts<Account>[]
}

export type GetDelegatesResponse = (ReplaceBigInts<Account> & {
  voteCasts: (ReplaceBigInts<VoteCast> | { proposalId: string; support: -1 })[]
})[]

export type GetDelegateResponse = ReplaceBigInts<Account> & {
  voteCasts: (ReplaceBigInts<VoteCast> & {
    proposal: ReplaceBigInts<Proposal>
  })[]
}

export type Minter = ReplaceBigInts<CappedMinter>
export type GetMintersResponse = Minter[]
