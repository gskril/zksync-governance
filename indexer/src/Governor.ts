import {
  ZkProtocolUpgradeVetoGovernor,
  ZkSupermajorityGovernor,
  ZkTokenGovernor,
} from 'shared/contracts'
import { type Hex, decodeFunctionData, isAddressEqual } from 'viem'

import { indexer } from './indexer'
import { createProposal, recordVote } from './proposals'

/**
 * The vetoed proposal a Supermajority Governor proposal would restore: its only action is the Veto
 * Governor's `overrideVeto(proposalId)`.
 */
function overriddenProposal(
  governor: Hex,
  targets: readonly Hex[],
  calldatas: readonly Hex[]
) {
  const [target, data] = [targets[0], calldatas[0]]
  if (!isAddressEqual(governor, ZkSupermajorityGovernor.address)) return null
  if (targets.length !== 1 || !target || !data) return null
  if (!isAddressEqual(target, ZkProtocolUpgradeVetoGovernor.address)) {
    return null
  }
  try {
    const call = decodeFunctionData({
      abi: ZkProtocolUpgradeVetoGovernor.abi,
      data,
    })
    return call.functionName === 'overrideVeto' ? call.args[0] : null
  } catch {
    return null
  }
}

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
  await db.insert('proposalCreatedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    proposalId: args.proposalId,
    proposer: args.proposer,
    targets: args.targets,
    values: args.values.map((v) => String(v)),
    signatures: args.signatures,
    calldatas: args.calldatas,
    voteStart: args.voteStart,
    voteEnd: args.voteEnd,
    description: args.description,
  })

  // Minimum number of for votes required for a proposal to be successful
  const quorum = await client.readContract({
    abi: ZkTokenGovernor.abi,
    address: event.log.address,
    functionName: 'quorum',
    args: [event.block.timestamp - 1n],
  })

  await createProposal(event, db, {
    quorum,
    optimistic: false,
    overridesProposalId: overriddenProposal(
      event.log.address,
      args.targets,
      args.calldatas
    ),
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
  await recordVote(event, db, 'votes')
})
