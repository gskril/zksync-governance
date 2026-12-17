// A ZIP's council vote and veto period share one `proposal` row: the council
// forwards a passed proposal to the Veto Governor under the same id.
import {
  ZkProtocolUpgradeCouncilGovernor as Council,
  ZkProtocolUpgradeVetoGovernor as Veto,
} from 'shared/contracts'

import { indexer } from './indexer'
import { createProposal, recordVote } from './proposals'

indexer.on('CouncilGovernor:ProposalCreated', async ({ event, db, client }) => {
  const quorum = await client.readContract({
    abi: Council.abi,
    address: event.log.address,
    functionName: 'quorum',
    args: [event.block.timestamp - 1n],
  })
  await createProposal(event, db, { quorum, optimistic: true })
})

indexer.on('CouncilGovernor:VoteCast', ({ event, db }) =>
  recordVote(event, db, 'votes')
)
indexer.on('CouncilGovernor:VoteCastWithParams', ({ event, db }) =>
  recordVote(event, db, 'votes')
)

indexer.on('CouncilGovernor:ProposalCanceled', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    { canceledAtTimestamp: event.block.timestamp }
  )
)

indexer.on('VetoGovernor:ProposalCreated', async ({ event, db, client }) => {
  const { proposalId, voteStart, voteEnd } = event.args
  const read = { abi: Veto.abi, address: event.log.address }
  // The contract uses the values at the snapshot (`voteStart`)
  const [vetoThreshold, extensionPct, pctDenominator, overrideDuration] =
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

  await db.update(
    'proposal',
    { id: proposalId },
    {
      vetoStartTimestamp: voteStart,
      vetoEndTimestamp: voteEnd,
      vetoExtended: false,
      vetoVotes: 0n,
      vetoThreshold,
      // 0% turns extensions off
      vetoExtensionThreshold: extensionPct
        ? (vetoThreshold * extensionPct) / pctDenominator
        : null,
      vetoOverrideDuration: BigInt(overrideDuration),
    }
  )
})

indexer.on('VetoGovernor:VoteCast', ({ event, db }) =>
  recordVote(event, db, 'veto')
)
indexer.on('VetoGovernor:VoteCastWithParams', ({ event, db }) =>
  recordVote(event, db, 'veto')
)

indexer.on('VetoGovernor:ProposalExtended', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    { vetoEndTimestamp: event.args.extendedDeadline, vetoExtended: true }
  )
)

indexer.on('VetoGovernor:ProposalVetoedByGuardian', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    { guardianVetoedAtTimestamp: event.block.timestamp }
  )
)

indexer.on('VetoGovernor:VetoOverridden', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    { vetoOverriddenAtTimestamp: event.block.timestamp }
  )
)

indexer.on('VetoGovernor:ProposalQueued', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    { queuedAtTimestamp: event.block.timestamp }
  )
)

// Also emitted when it's executed through the Council Governor
indexer.on('VetoGovernor:ProposalExecuted', ({ event, db }) =>
  db.update(
    'proposal',
    { id: event.args.proposalId },
    {
      executedAtTimestamp: event.block.timestamp,
      executeTransaction: event.transaction.hash,
    }
  )
)
