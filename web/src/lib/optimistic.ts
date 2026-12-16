// ZIPs since ZIP-21: council members vote on the Council Governor
// (`proposal.governor`), then queueing opens a veto period on the Veto Governor
import type { EnhancedProposal, Stage, Status } from 'indexer/types'
import { ZkProtocolUpgradeVetoGovernor } from 'shared/contracts'
import type { Address } from 'viem'

type P = Pick<
  EnhancedProposal,
  | 'stage'
  | 'status'
  | 'governor'
  | 'startTimestamp'
  | 'endTimestamp'
  | 'vetoStartTimestamp'
  | 'vetoEndTimestamp'
  | 'guardianVetoedAtTimestamp'
>

/** Takes votes on the proposal now, and queues it */
export function activeGovernor(p: Pick<P, 'stage' | 'governor'>): Address {
  return p.stage === 'veto' ? ZkProtocolUpgradeVetoGovernor.address : p.governor
}

export function votingPeriod(p: P) {
  return {
    start: p.vetoStartTimestamp ?? p.startTimestamp,
    end: p.vetoEndTimestamp ?? p.endTimestamp,
  }
}

/** A council that passed before its deadline, or a Foundation veto */
export function endedEarly(p: P) {
  if (p.stage === 'council') return p.status === 'succeeded'
  return p.stage === 'veto' && p.guardianVetoedAtTimestamp != null
}

export function statusLabel({
  status,
  stage,
}: {
  status: Status
  stage?: Stage
}) {
  if (stage === 'council' && status === 'active') return 'Council vote'
  if (stage === 'council' && status === 'succeeded') return 'Council passed'
  if (stage === 'veto' && status === 'active') return 'Veto period'
  return status === 'succeeded' ? 'Passed' : status
}

export function seats(weight: string) {
  const n = Number(BigInt(weight) / BigInt(1e18))
  return `${n} ${n === 1 ? 'seat' : 'seats'}`
}
