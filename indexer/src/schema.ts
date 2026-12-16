/**
 * zkSync governance schema. Plain data with no runtime dependencies besides
 * `@gregskril/evm-indexer/schema`, so the API can import it for typed queries:
 *
 *   const db = new Kysely<Database<typeof schema>>({ dialect, plugins: [new IndexerPlugin(schema)] })
 */
import { t, table } from '@gregskril/evm-indexer/schema'
import type { Hex } from 'viem'

export const schema = {
  proposal: table({
    id: t.bigint().primaryKey(),
    title: t.text().notNull(),
    createdAtBlock: t.bigint().notNull(),
    createdAtTimestamp: t.bigint().notNull(),
    queuedAtTimestamp: t.bigint(),
    executedAtTimestamp: t.bigint(),
    canceledAtTimestamp: t.bigint(),
    quorum: t.bigint().notNull(),
    forVotes: t.bigint().notNull(),
    againstVotes: t.bigint().notNull(),
    abstainVotes: t.bigint().notNull(),
    createTransaction: t.hex().notNull(),
    executeTransaction: t.hex(),
    descriptionHash: t.hex().notNull(),
    governor: t.hex().notNull(),
    summary: t.text(),
    proposer: t.hex().notNull(),
    targets: t.json<readonly Hex[]>().notNull(),
    values: t.json<readonly string[]>().notNull(),
    signatures: t.json<readonly string[]>().notNull(),
    calldatas: t.json<readonly Hex[]>().notNull(),
    startTimestamp: t.bigint().notNull(),
    endTimestamp: t.bigint().notNull(),
    description: t.text().notNull(),
    /**
     * A protocol upgrade under optimistic governance (ZIP-21): proposed on the Council Governor, which
     * votes on it first. The vote and timestamp columns above are the council's. Once it passes and is
     * queued, delegates can veto it on the Veto Governor, under the same id (the `veto…` columns).
     */
    optimistic: t.bool().notNull(),
    /** When delegates can start vetoing. Set once the council forwards the proposal. */
    vetoStartTimestamp: t.bigint(),
    /** When the veto period ends. Moves later once if veto votes reach `vetoExtensionThreshold`. */
    vetoEndTimestamp: t.bigint(),
    vetoExtended: t.bool(),
    vetoVotes: t.bigint(),
    /** Veto votes that defeat the proposal */
    vetoThreshold: t.bigint(),
    /** Veto votes that extend the veto period */
    vetoExtensionThreshold: t.bigint(),
    /** Seconds after the veto period during which a veto can be overridden */
    vetoOverrideDuration: t.bigint(),
    guardianVetoedAtTimestamp: t.bigint(),
    vetoOverriddenAtTimestamp: t.bigint(),
    /** A Supermajority Governor proposal's target: the vetoed proposal it would restore */
    overridesProposalId: t.bigint(),
  }),
  proposalCanceledEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    proposalId: t.bigint().notNull(),
  }),
  proposalCreatedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    proposalId: t.bigint().notNull(),
    proposer: t.hex().notNull(),
    targets: t.json<readonly Hex[]>().notNull(),
    values: t.json<readonly string[]>().notNull(),
    signatures: t.json<readonly string[]>().notNull(),
    calldatas: t.json<readonly Hex[]>().notNull(),
    voteStart: t.bigint().notNull(),
    voteEnd: t.bigint().notNull(),
    description: t.text().notNull(),
  }),
  proposalExtendedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    proposalId: t.bigint().notNull(),
    extendedDeadline: t.bigint().notNull(),
  }),
  proposalExecutedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    transaction: t.hex().notNull(),
    proposalId: t.bigint().notNull(),
  }),
  proposalQueuedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    proposalId: t.bigint().notNull(),
    eta: t.bigint().notNull(),
  }),
  timelockChangeEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    oldTimelock: t.hex().notNull(),
    newTimelock: t.hex().notNull(),
  }),
  voteCastEvent: table(
    {
      id: t.text().primaryKey(),
      timestamp: t.bigint().notNull(),
      transaction: t.hex().notNull(),
      /** The governor voted on: a ZIP's council and veto votes share its proposal id */
      governor: t.hex().notNull(),
      voter: t.hex().notNull(),
      proposalId: t.bigint().notNull(),
      proposalStartTimestamp: t.bigint().notNull(),
      support: t.int().notNull(),
      weight: t.bigint().notNull(),
      reason: t.text().notNull(),
    },
    { indexes: [['proposalId'], ['voter']] }
  ),
  account: table(
    { address: t.hex().primaryKey(), delegate: t.hex(), votes: t.bigint() },
    { indexes: [['votes']] }
  ),
  delegateChangedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    delegator: t.hex().notNull(),
    fromDelegate: t.hex().notNull(),
    toDelegate: t.hex().notNull(),
  }),
  delegateVotesChangedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    delegate: t.hex().notNull(),
    previousBalance: t.bigint().notNull(),
    newBalance: t.bigint().notNull(),
  }),
  cappedMinterCreatedEvent: table({
    id: t.text().primaryKey(),
    timestamp: t.bigint().notNull(),
    minter: t.hex().notNull(),
  }),
  cappedMinter: table({
    address: t.hex().primaryKey(),
    createdAt: t.int().notNull(),
    mintable: t.hex().notNull(),
    admin: t.hex().notNull(),
    cap: t.bigint().notNull(),
    minted: t.bigint().notNull(),
    startTime: t.int().notNull(),
    expirationTime: t.int().notNull(),
    minter: t.hex().notNull(),
  }),
}
