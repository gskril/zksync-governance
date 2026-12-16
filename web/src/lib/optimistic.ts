// Optimistic governance for protocol upgrades (ZIPs), since ZIP-21. Council
// members vote on a ZIP on the Council Governor (`proposal.governor`). Once
// two vote for it, it's queued, which opens a veto period on the Veto
// Governor: it passes unless delegates veto it with enough ZK, or the ZKsync
// Foundation vetoes it. A Supermajority Governor vote can override a veto.
import type { EnhancedProposal, Stage, Status } from 'indexer/types'
import { ZkProtocolUpgradeVetoGovernor } from 'shared/contracts'
import type { Address } from 'viem'

type Staged = Pick<EnhancedProposal, 'stage' | 'governor'>

/** The governor that takes votes on the proposal now, and queues it */
export function activeGovernor(proposal: Staged): Address {
  return proposal.stage === 'veto'
    ? ZkProtocolUpgradeVetoGovernor.address
    : proposal.governor
}

/** When the current vote (the council's, or the veto period) starts and ends */
export function votingPeriod(
  proposal: Pick<
    EnhancedProposal,
    | 'stage'
    | 'startTimestamp'
    | 'endTimestamp'
    | 'vetoStartTimestamp'
    | 'vetoEndTimestamp'
  >
) {
  if (proposal.stage === 'veto') {
    return {
      start: proposal.vetoStartTimestamp!,
      end: proposal.vetoEndTimestamp!,
    }
  }
  return { start: proposal.startTimestamp, end: proposal.endTimestamp }
}

/** A status for people: the stage matters for `pending`, `active` and `succeeded` */
export function statusLabel({
  status,
  stage,
}: {
  status: Status
  stage?: Stage
}) {
  if (stage === 'council') {
    if (status === 'active') return 'Council vote'
    if (status === 'succeeded') return 'Council passed'
  }
  if (stage === 'veto' && status === 'active') return 'Veto period'
  if (status === 'succeeded') return 'Passed'
  return status
}

/** A council vote's weight, in seats (one per member) */
export function seats(weight: string) {
  const n = Number(BigInt(weight) / BigInt(1e18))
  return `${n} ${n === 1 ? 'seat' : 'seats'}`
}
