/// <reference types="bun-types" />
import { expect, test } from 'bun:test'

import { proposalProfile } from './cache'

const now = Math.floor(Date.now() / 1000)

test('a ZIP is not cached just after its veto period ends', () => {
  const zip = {
    status: 'succeeded' as const,
    endTimestamp: String(now - 6 * 86_400),
    vetoEndTimestamp: String(now - 60),
  }
  expect(proposalProfile(zip)).toBe('none')
  expect(
    proposalProfile({ ...zip, vetoEndTimestamp: String(now - 3600) })
  ).toBe('live')
})

test('a standard proposal that passed is cached', () => {
  expect(
    proposalProfile({
      status: 'succeeded',
      endTimestamp: String(now - 60),
      vetoEndTimestamp: null,
    })
  ).toBe('live')
})
