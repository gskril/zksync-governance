// Protocol upgrades under optimistic governance (ZIP-21). A proposal starts on the Council Governor,
// where council members vote. Queueing it once it passes forwards it to the Veto Governor under the
// same id, where delegates can veto it. If they don't, it's queued in the Protocol Timelock on the
// Veto Governor and executed through the Council Governor. Both stages share one `proposal` row.
import {
  ZkProtocolUpgradeCouncilGovernor,
  ZkProtocolUpgradeVetoGovernor,
} from 'shared/contracts'

import { indexer } from './indexer'
import { createProposal, recordVote } from './proposals'

indexer.on('CouncilGovernor:ProposalCreated', async ({ event, db, client }) => {
  // For votes (in council seats) the proposal needs to pass
  const quorum = await client.readContract({
    abi: ZkProtocolUpgradeCouncilGovernor.abi,
    address: event.log.address,
    functionName: 'quorum',
    args: [event.block.timestamp - 1n],
  })

  await createProposal(event, db, { quorum, optimistic: true })
})

indexer.on('CouncilGovernor:VoteCast', async ({ event, db }) => {
  await recordVote(event, db, 'votes')
})

indexer.on('CouncilGovernor:VoteCastWithParams', async ({ event, db }) => {
  await recordVote(event, db, 'votes')
})

// Its proposer can cancel it before council voting starts
indexer.on('CouncilGovernor:ProposalCanceled', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { canceledAtTimestamp: event.block.timestamp }
  )
})

// Executing on the Council Governor executes on the Veto Governor too, in the same call
indexer.on('CouncilGovernor:ProposalExecuted', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    {
      executedAtTimestamp: event.block.timestamp,
      executeTransaction: event.transaction.hash,
    }
  )
})

// The council queued the proposal, which forwarded it here
indexer.on('VetoGovernor:ProposalCreated', async ({ event, db, client }) => {
  const { proposalId, voteStart, voteEnd } = event.args
  const read = {
    abi: ZkProtocolUpgradeVetoGovernor.abi,
    address: event.log.address,
  }

  // Each proposal uses the thresholds in force at its snapshot (`voteStart`)
  const [vetoThreshold, extensionPct, pctDenominator, vetoOverrideDuration] =
    await Promise.all([
      client.readContract({
        ...read,
        functionName: 'vetoThreshold',
        args: [voteStart],
      }),
      client.readContract({
        ...read,
        functionName: 'minorVetoExtensionThresholdPct',
        args: [voteStart],
      }),
      client.readContract({
        ...read,
        functionName: 'minorVetoExtensionThresholdDenominator',
      }),
      client.readContract({ ...read, functionName: 'vetoOverrideDuration' }),
    ])

  const found = await db.update(
    'proposal',
    { id: proposalId },
    {
      vetoStartTimestamp: voteStart,
      vetoEndTimestamp: voteEnd,
      vetoExtended: false,
      vetoVotes: 0n,
      vetoThreshold,
      // A percentage of 0 turns extensions off
      vetoExtensionThreshold:
        extensionPct === 0n
          ? null
          : (vetoThreshold * extensionPct) / pctDenominator,
      vetoOverrideDuration: BigInt(vetoOverrideDuration),
    }
  )
  // Only the Council Governor can propose here, so its proposal is always indexed first
  if (!found)
    console.warn(`Veto proposal ${proposalId} has no council proposal`)
})

indexer.on('VetoGovernor:VoteCast', async ({ event, db }) => {
  await recordVote(event, db, 'veto')
})

indexer.on('VetoGovernor:VoteCastWithParams', async ({ event, db }) => {
  await recordVote(event, db, 'veto')
})

// Veto votes reached the extension threshold
indexer.on('VetoGovernor:ProposalExtended', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { vetoEndTimestamp: event.args.extendedDeadline, vetoExtended: true }
  )
})

// The ZKsync Foundation vetoed it, while it was pending or active
indexer.on('VetoGovernor:ProposalVetoedByGuardian', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { guardianVetoedAtTimestamp: event.block.timestamp }
  )
})

// A Supermajority Governor proposal restored a vetoed proposal
indexer.on('VetoGovernor:VetoOverridden', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { vetoOverriddenAtTimestamp: event.block.timestamp }
  )
})

// Queued in the Protocol Timelock. Executing it then goes through the Council Governor.
indexer.on('VetoGovernor:ProposalQueued', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { queuedAtTimestamp: event.block.timestamp }
  )
})

indexer.on('VetoGovernor:ProposalExecuted', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    {
      executedAtTimestamp: event.block.timestamp,
      executeTransaction: event.transaction.hash,
    }
  )
})

indexer.on('VetoGovernor:ProposalCanceled', async ({ event, db }) => {
  await db.update(
    'proposal',
    { id: event.args.proposalId },
    { canceledAtTimestamp: event.block.timestamp }
  )
})
