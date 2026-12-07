/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import type { EnhancedProposalWithVotes } from 'indexer/types'
import { ZkTokenGovernor } from 'shared/contracts'
import { type Log, encodeAbiParameters, encodeEventTopics } from 'viem'

import { ownVoteFromReceipt, withOwnVote } from './own-vote'

const GOVERNOR = '0x00000000000000000000000000000000000000aa'
const VOTER = '0x00000000000000000000000000000000000000bb'

const proposal = {
  id: '7',
  governor: GOVERNOR,
  forVotes: '1000',
  againstVotes: '0',
  abstainVotes: '0',
  startTimestamp: '1',
  votes: [],
  didntVote: [{ address: VOTER, votes: '100', delegate: null }],
} as unknown as EnhancedProposalWithVotes

function voteCastLog(address: string, proposalId: bigint): Log {
  return {
    address,
    topics: encodeEventTopics({
      abi: ZkTokenGovernor.abi,
      eventName: 'VoteCast',
      args: { voter: VOTER },
    }),
    data: encodeAbiParameters(
      [
        { type: 'uint256' },
        { type: 'uint8' },
        { type: 'uint256' },
        { type: 'string' },
      ],
      [proposalId, 1, BigInt(100), 'because']
    ),
    transactionHash: `0x${'11'.repeat(32)}`,
  } as unknown as Log
}

describe('ownVoteFromReceipt', () => {
  test('reads the vote from the governor’s VoteCast log', () => {
    expect(
      ownVoteFromReceipt([voteCastLog(GOVERNOR, BigInt(7))], proposal)
    ).toMatchObject({
      voter: VOTER,
      support: 1,
      weight: '100',
      reason: 'because',
    })
  })

  test('ignores other governors and proposals', () => {
    const other = '0x00000000000000000000000000000000000000cc'
    expect(
      ownVoteFromReceipt([voteCastLog(other, BigInt(7))], proposal)
    ).toBeUndefined()
    expect(
      ownVoteFromReceipt([voteCastLog(GOVERNOR, BigInt(8))], proposal)
    ).toBeUndefined()
  })
})

describe('withOwnVote', () => {
  const vote = ownVoteFromReceipt([voteCastLog(GOVERNOR, BigInt(7))], proposal)!

  test('counts the vote while the page has the totals from before it', () => {
    const shown = withOwnVote(proposal, vote)
    expect(shown.forVotes).toBe('1100')
    expect(shown.votes[0].voter).toBe(VOTER)
    expect(shown.didntVote).toEqual([])
  })

  test('stops once the totals change, even if the vote isn’t listed', () => {
    // The indexer only lists votes of at least 5,000 ZK
    const indexed = { ...proposal, forVotes: '1100' }
    expect(withOwnVote(indexed, vote)).toBe(indexed)
  })
})
