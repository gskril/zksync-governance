import type { EnhancedProposalSummary, Stage, Status } from 'indexer/types'
import { ZkProtocolUpgradeVetoGovernor } from 'shared/contracts'
import type { Address } from 'viem'

import { parseVotes } from './utils'

type P = EnhancedProposalSummary

export function activeGovernor(p: Pick<P, 'stage' | 'governor'>): Address {
  return p.stage === 'veto' ? ZkProtocolUpgradeVetoGovernor.address : p.governor
}

export function votingPeriod(p: P) {
  return {
    start: p.vetoStartTimestamp ?? p.startTimestamp,
    end: p.vetoEndTimestamp ?? p.endTimestamp,
  }
}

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
  const n = parseVotes(weight)
  return `${n} ${n === 1 ? 'seat' : 'seats'}`
}
