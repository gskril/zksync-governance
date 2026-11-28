import { replaceBigInts } from 'evm-indexer'
import { indexer } from '../indexer.config'
import {
  proposal,
  proposalCanceledEvent,
  proposalCreatedEvent,
  proposalExecutedEvent,
  proposalExtendedEvent,
  proposalQueuedEvent,
  timelockChangeEvent,
  voteCastEvent,
} from '../schema'
import { keccak256, toHex } from 'viem/utils'

import { getSummary, getTitle, removeTitle } from './utils'

indexer.on('Governor:ProposalCanceled', async ({ event, context }) => {
  await context.db.insert(proposalCanceledEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
  })

  await context.db.update(proposal, { id: event.args.proposalId }).set({
    canceledAtTimestamp: event.block.timestamp,
  })
})

indexer.on('Governor:ProposalCreated', async ({ event, context }) => {
  await context.db.insert(proposalCreatedEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
    values: replaceBigInts(event.args.values, (v) => String(v)),
  })

  // Minimum number of cast voted required for a proposal to be successful
  const quorum = await context.client.readContract({
    abi: context.contracts.Governor.abi,
    address: event.log.address,
    functionName: 'quorum',
    args: [event.block.timestamp - 1n],
  })

  await context.db.insert(proposal).values({
    ...event.args,
    id: event.args.proposalId,
    title: getTitle(event.args.description),
    createdAtBlock: event.block.number,
    createdAtTimestamp: event.block.timestamp,
    quorum,
    forVotes: 0n,
    againstVotes: 0n,
    abstainVotes: 0n,
    createTransaction: event.transaction.hash,
    descriptionHash: keccak256(toHex(event.args.description)),
    summary: getSummary(event.args.description),
    startTimestamp: event.args.voteStart,
    endTimestamp: event.args.voteEnd,
    governor: event.log.address,

    // Format raw args
    values: replaceBigInts(event.args.values, (v) => String(v)),
    description: removeTitle(event.args.description),
  })
})

indexer.on('Governor:ProposalExtended', async ({ event, context }) => {
  await context.db.insert(proposalExtendedEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
  })

  await context.db.update(proposal, { id: event.args.proposalId }).set({
    endTimestamp: event.args.extendedDeadline,
  })
})

indexer.on('Governor:ProposalExecuted', async ({ event, context }) => {
  await context.db.insert(proposalExecutedEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
    transaction: event.transaction.hash,
  })

  await context.db.update(proposal, { id: event.args.proposalId }).set({
    executedAtTimestamp: event.block.timestamp,
    executeTransaction: event.transaction.hash,
  })
})

indexer.on('Governor:ProposalQueued', async ({ event, context }) => {
  await context.db.insert(proposalQueuedEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
  })

  await context.db.update(proposal, { id: event.args.proposalId }).set({
    queuedAtTimestamp: event.block.timestamp,
  })
})

indexer.on('Governor:TimelockChange', async ({ event, context }) => {
  await context.db.insert(timelockChangeEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
  })
})

indexer.on('Governor:VoteCast', async ({ event, context }) => {
  const proposalRow = await context.db.find(proposal, {
    id: event.args.proposalId,
  })

  // 0 = for, 1 = against, 2 = abstain
  await context.db.insert(voteCastEvent).values({
    ...event.args,
    id: event.id,
    timestamp: event.block.timestamp,
    transaction: event.transaction.hash,
    proposalStartTimestamp: proposalRow?.startTimestamp ?? 0n,
  })

  if (event.args.support === 0) {
    await context.db
      .update(proposal, { id: event.args.proposalId })
      .set((row) => ({
        againstVotes: row.againstVotes + event.args.weight,
      }))
  }

  if (event.args.support === 1) {
    await context.db
      .update(proposal, { id: event.args.proposalId })
      .set((row) => ({
        forVotes: row.forVotes + event.args.weight,
      }))
  }

  if (event.args.support === 2) {
    await context.db
      .update(proposal, { id: event.args.proposalId })
      .set((row) => ({
        abstainVotes: row.abstainVotes + event.args.weight,
      }))
  }
})
