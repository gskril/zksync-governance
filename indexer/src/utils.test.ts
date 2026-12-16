import { afterAll, expect, setSystemTime, test } from 'bun:test'

import { getPropStage, getPropStatus, toJson } from './utils'

const NOW = 1_800_000_000
const DAY = 86_400
const at = (days: number) => BigInt(NOW + days * DAY)
const ZK = (n: number) => BigInt(n) * 10n ** 18n

const standard = {
  executedAtTimestamp: null as bigint | null,
  canceledAtTimestamp: null as bigint | null,
  queuedAtTimestamp: null as bigint | null,
  startTimestamp: at(-1),
  endTimestamp: at(1),
  forVotes: 0n,
  againstVotes: 0n,
  quorum: ZK(630_000_000),
  optimistic: false,
  vetoStartTimestamp: null as bigint | null,
  vetoEndTimestamp: null as bigint | null,
  vetoVotes: null as bigint | null,
  vetoThreshold: null as bigint | null,
  guardianVetoedAtTimestamp: null as bigint | null,
  vetoOverriddenAtTimestamp: null as bigint | null,
}
const council = { ...standard, optimistic: true, quorum: ZK(2) }
const veto = {
  ...council,
  forVotes: ZK(2),
  vetoStartTimestamp: at(-1),
  vetoEndTimestamp: at(4),
  vetoVotes: 0n,
  vetoThreshold: ZK(630_000_000),
}
const vetoEnded = { ...veto, vetoEndTimestamp: at(-1) }

setSystemTime(new Date(NOW * 1000))
afterAll(() => setSystemTime())

test.each([
  ['standard, voting', standard, 'active'],
  [
    'standard, passed',
    { ...standard, endTimestamp: at(-1), forVotes: ZK(700_000_000) },
    'succeeded',
  ],
  [
    'standard, more against',
    {
      ...standard,
      endTimestamp: at(-1),
      forVotes: ZK(700_000_000),
      againstVotes: ZK(800_000_000),
    },
    'defeated',
  ],
  [
    'standard, no quorum',
    { ...standard, endTimestamp: at(-1), forVotes: ZK(1) },
    'defeated',
  ],
  ['council, pending', { ...council, startTimestamp: at(1) }, 'pending'],
  ['council, 1 seat for', { ...council, forVotes: ZK(1) }, 'active'],
  [
    'council, passes early despite against',
    { ...council, forVotes: ZK(2), againstVotes: ZK(6) },
    'succeeded',
  ],
  [
    'council, ended short',
    { ...council, forVotes: ZK(1), endTimestamp: at(-1) },
    'defeated',
  ],
  ['council, canceled', { ...council, canceledAtTimestamp: at(0) }, 'canceled'],
  ['veto, pending', { ...veto, vetoStartTimestamp: at(1) }, 'pending'],
  ['veto, active', veto, 'active'],
  [
    'veto, active past the threshold',
    { ...veto, vetoVotes: ZK(700_000_000) },
    'active',
  ],
  [
    'veto, ended unvetoed',
    { ...vetoEnded, vetoVotes: ZK(629_999_999) },
    'succeeded',
  ],
  ['veto, vetoed', { ...vetoEnded, vetoVotes: ZK(630_000_000) }, 'vetoed'],
  [
    'veto, guardian veto',
    { ...veto, guardianVetoedAtTimestamp: at(0) },
    'vetoed',
  ],
  [
    'veto, vote veto overridden',
    {
      ...vetoEnded,
      vetoVotes: ZK(700_000_000),
      vetoOverriddenAtTimestamp: at(0),
    },
    'succeeded',
  ],
  [
    'veto, guardian veto overridden',
    {
      ...vetoEnded,
      guardianVetoedAtTimestamp: at(-2),
      vetoOverriddenAtTimestamp: at(0),
    },
    'succeeded',
  ],
  ['veto, queued', { ...vetoEnded, queuedAtTimestamp: at(0) }, 'queued'],
  [
    'veto, executed',
    { ...vetoEnded, queuedAtTimestamp: at(0), executedAtTimestamp: at(0) },
    'executed',
  ],
  [
    'API strings',
    toJson({ ...vetoEnded, vetoVotes: ZK(700_000_000) }),
    'vetoed',
  ],
] as const)('%s', (_, prop, status) => {
  expect(getPropStatus(prop)).toBe(status)
})

test('stage', () => {
  expect(getPropStage(standard)).toBeNull()
  expect(getPropStage(council)).toBe('council')
  expect(getPropStage(veto)).toBe('veto')
})
