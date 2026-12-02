import { ZkTokenGovernor } from 'shared/contracts'
import { keccak256, toHex } from 'viem'

import { indexer } from './indexer'
import { getSummary, getTitle, removeTitle } from './utils'

indexer.on('Governor:ProposalCanceled', async ({ event, db }) => {
  await db.insert('proposalCanceledEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    proposalId: event.args.proposalId,
  })

  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { canceledAtTimestamp: event.block.timestamp }
  )
})

indexer.on('Governor:ProposalCreated', async ({ event, db, client }) => {
  const args = event.args
  const values = args.values.map((v) => String(v))

  await db.insert('proposalCreatedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    proposalId: args.proposalId,
    proposer: args.proposer,
    targets: args.targets,
    values,
    signatures: args.signatures,
    calldatas: args.calldatas,
    voteStart: args.voteStart,
    voteEnd: args.voteEnd,
    description: args.description,
  })

  // Minimum number of cast voted required for a proposal to be successful
  const quorum = await client.readContract({
    abi: ZkTokenGovernor.abi,
    address: event.log.address,
    functionName: 'quorum',
    args: [event.block.timestamp - 1n],
  })

  await db.insert('proposal', {
    id: args.proposalId,
    title: getTitle(args.description),
    createdAtBlock: event.block.number,
    createdAtTimestamp: event.block.timestamp,
    quorum,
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
    values,
    signatures: args.signatures,
    calldatas: args.calldatas,
    description: removeTitle(args.description),
  })
})

indexer.on('Governor:ProposalExtended', async ({ event, db }) => {
  await db.insert('proposalExtendedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    proposalId: event.args.proposalId,
    extendedDeadline: event.args.extendedDeadline,
  })

  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { endTimestamp: event.args.extendedDeadline }
  )
})

indexer.on('Governor:ProposalExecuted', async ({ event, db }) => {
  await db.insert('proposalExecutedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    transaction: event.transaction.hash,
    proposalId: event.args.proposalId,
  })

  await db.update(
    'proposal',
    { id: event.args.proposalId },
    {
      executedAtTimestamp: event.block.timestamp,
      executeTransaction: event.transaction.hash,
    }
  )
})

indexer.on('Governor:ProposalQueued', async ({ event, db }) => {
  await db.insert('proposalQueuedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    proposalId: event.args.proposalId,
    eta: event.args.eta,
  })

  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { queuedAtTimestamp: event.block.timestamp }
  )
})

indexer.on('Governor:TimelockChange', async ({ event, db }) => {
  await db.insert('timelockChangeEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    oldTimelock: event.args.oldTimelock,
    newTimelock: event.args.newTimelock,
  })
})

indexer.on('Governor:VoteCast', async ({ event, db }) => {
  const args = event.args
  const proposal = await db.find('proposal', { id: args.proposalId })

  await db.insert('voteCastEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    transaction: event.transaction.hash,
    voter: args.voter,
    proposalId: args.proposalId,
    proposalStartTimestamp: proposal?.startTimestamp ?? 0n,
    support: args.support,
    weight: args.weight,
    reason: args.reason,
  })

  // 0 = against, 1 = for, 2 = abstain
  const column =
    args.support === 0
      ? 'againstVotes'
      : args.support === 1
        ? 'forVotes'
        : args.support === 2
          ? 'abstainVotes'
          : undefined

  if (column) {
    await db.update('proposal', { id: args.proposalId }, (row) => ({
      [column]: row[column] + args.weight,
    }))
  }
})
