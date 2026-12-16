import { afterEach, describe, expect, setSystemTime, test } from 'bun:test'

import { getPropStage, getPropStatus } from './utils'

const NOW = 1_800_000_000
const DAY = 86_400
const ZK = (n: number) => BigInt(n) * 10n ** 18n

const standard = {
  executedAtTimestamp: null,
  canceledAtTimestamp: null,
  queuedAtTimestamp: null,
  startTimestamp: BigInt(NOW - DAY),
  endTimestamp: BigInt(NOW + DAY),
  forVotes: 0n,
  againstVotes: 0n,
  quorum: ZK(630_000_000),
  optimistic: false,
  vetoStartTimestamp: null,
  vetoEndTimestamp: null,
  vetoVotes: null,
  vetoThreshold: null,
  guardianVetoedAtTimestamp: null,
  vetoOverriddenAtTimestamp: null,
}

/** A ZIP in its council vote: 2 seats to pass */
const council = { ...standard, optimistic: true, quorum: ZK(2) }

/** A ZIP the council forwarded, in its veto period */
const veto = {
  ...council,
  forVotes: ZK(2),
  startTimestamp: BigInt(NOW - 5 * DAY),
  endTimestamp: BigInt(NOW - 2 * DAY),
  vetoStartTimestamp: BigInt(NOW - DAY),
  vetoEndTimestamp: BigInt(NOW + 4 * DAY),
  vetoVotes: 0n,
  vetoThreshold: ZK(630_000_000),
}
const vetoEnded = {
  ...veto,
  vetoStartTimestamp: BigInt(NOW - 6 * DAY),
  vetoEndTimestamp: BigInt(NOW - DAY),
}

setSystemTime(new Date(NOW * 1000))
afterEach(() => setSystemTime(new Date(NOW * 1000)))

describe('standard proposals', () => {
  test('need quorum and more for than against', () => {
    expect(getPropStatus(standard)).toBe('active')
    const ended = { ...standard, endTimestamp: BigInt(NOW - 1) }
    expect(getPropStatus({ ...ended, forVotes: ZK(700_000_000) })).toBe(
      'succeeded'
    )
    expect(
      getPropStatus({
        ...ended,
        forVotes: ZK(700_000_000),
        againstVotes: ZK(800_000_000),
      })
    ).toBe('defeated')
    expect(getPropStatus({ ...ended, forVotes: ZK(1) })).toBe('defeated')
  })

  test('have no stage', () => {
    expect(getPropStage(standard)).toBeNull()
  })
})

describe('optimistic proposals in the council vote', () => {
  test('are pending, then active', () => {
    expect(getPropStage(council)).toBe('council')
    expect(getPropStatus({ ...council, startTimestamp: BigInt(NOW + 1) })).toBe(
      'pending'
    )
    expect(getPropStatus({ ...council, forVotes: ZK(1) })).toBe('active')
  })

  test('pass as soon as two members vote for, whatever the against votes', () => {
    expect(
      getPropStatus({ ...council, forVotes: ZK(2), againstVotes: ZK(6) })
    ).toBe('succeeded')
  })

  test('fail if voting ends without two for votes', () => {
    expect(
      getPropStatus({
        ...council,
        forVotes: ZK(1),
        endTimestamp: BigInt(NOW - 1),
      })
    ).toBe('defeated')
  })

  test('can be canceled', () => {
    expect(
      getPropStatus({ ...council, canceledAtTimestamp: BigInt(NOW) })
    ).toBe('canceled')
  })
})

describe('optimistic proposals in the veto period', () => {
  test('are pending, then active', () => {
    expect(getPropStage(veto)).toBe('veto')
    expect(
      getPropStatus({ ...veto, vetoStartTimestamp: BigInt(NOW + 1) })
    ).toBe('pending')
    expect(getPropStatus(veto)).toBe('active')
  })

  test('stay active until the deadline, even past the threshold', () => {
    expect(getPropStatus({ ...veto, vetoVotes: ZK(700_000_000) })).toBe(
      'active'
    )
  })

  test('pass unless vetoed', () => {
    expect(getPropStatus(vetoEnded)).toBe('succeeded')
    expect(getPropStatus({ ...vetoEnded, vetoVotes: ZK(629_999_999) })).toBe(
      'succeeded'
    )
    expect(getPropStatus({ ...vetoEnded, vetoVotes: ZK(630_000_000) })).toBe(
      'vetoed'
    )
  })

  test('are vetoed by the guardian right away', () => {
    expect(
      getPropStatus({ ...veto, guardianVetoedAtTimestamp: BigInt(NOW) })
    ).toBe('vetoed')
  })

  test('pass again once a veto is overridden', () => {
    const overridden = { vetoOverriddenAtTimestamp: BigInt(NOW) }
    expect(
      getPropStatus({
        ...vetoEnded,
        vetoVotes: ZK(700_000_000),
        ...overridden,
      })
    ).toBe('succeeded')
    expect(
      getPropStatus({
        ...vetoEnded,
        guardianVetoedAtTimestamp: BigInt(NOW - 2 * DAY),
        ...overridden,
      })
    ).toBe('succeeded')
  })

  test('are queued, then executed', () => {
    expect(
      getPropStatus({ ...vetoEnded, queuedAtTimestamp: BigInt(NOW) })
    ).toBe('queued')
    expect(
      getPropStatus({
        ...vetoEnded,
        queuedAtTimestamp: BigInt(NOW - 1),
        executedAtTimestamp: BigInt(NOW),
      })
    ).toBe('executed')
  })

  test('read API responses (strings)', () => {
    expect(
      getPropStatus({
        ...vetoEnded,
        startTimestamp: String(vetoEnded.startTimestamp),
        endTimestamp: String(vetoEnded.endTimestamp),
        forVotes: '2000000000000000000',
        againstVotes: '0',
        quorum: '2000000000000000000',
        vetoStartTimestamp: String(vetoEnded.vetoStartTimestamp),
        vetoEndTimestamp: String(vetoEnded.vetoEndTimestamp),
        vetoVotes: String(ZK(700_000_000)),
        vetoThreshold: String(ZK(630_000_000)),
      })
    ).toBe('vetoed')
  })
})
