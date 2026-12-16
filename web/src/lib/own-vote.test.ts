/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import type { EnhancedProposalWithVotes } from 'indexer/types'
import {
  ZkProtocolUpgradeVetoGovernor,
  ZkTokenGovernor,
} from 'shared/contracts'
import { type Log, encodeAbiParameters, encodeEventTopics } from 'viem'

import { ownVoteFromReceipt, withOwnVote } from './own-vote'

const GOVERNOR = '0x00000000000000000000000000000000000000aa'
const VOTER = '0x00000000000000000000000000000000000000bb'

const proposal = {
  id: '7',
  governor: GOVERNOR,
  optimistic: false,
  stage: null,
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
      ownVoteFromReceipt([voteCastLog(GOVERNOR, BigInt(7))], proposal, GOVERNOR)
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
      ownVoteFromReceipt([voteCastLog(other, BigInt(7))], proposal, GOVERNOR)
    ).toBeUndefined()
    expect(
      ownVoteFromReceipt([voteCastLog(GOVERNOR, BigInt(8))], proposal, GOVERNOR)
    ).toBeUndefined()
  })
})

describe('withOwnVote', () => {
  const vote = ownVoteFromReceipt(
    [voteCastLog(GOVERNOR, BigInt(7))],
    proposal,
    GOVERNOR
  )!

  test('counts the vote until the indexer has it', () => {
    const shown = withOwnVote(proposal, { vote })
    expect(shown.forVotes).toBe('1100')
    expect(shown.votes[0].voter).toBe(VOTER)
    expect(shown.didntVote).toEqual([])
  })

  test('still counts it when someone else’s vote changes the totals', () => {
    const othersVoted = { ...proposal, againstVotes: '500' }
    expect(withOwnVote(othersVoted, { vote }).forVotes).toBe('1100')
  })

  test('keeps counting it over the data shown when the indexer caught up', () => {
    // The page hasn't reloaded yet
    expect(
      withOwnVote(proposal, { vote, indexedAfter: proposal }).forVotes
    ).toBe('1100')
  })

  test('stops once data from after the indexer caught up arrives', () => {
    // Even if the vote isn't listed: the indexer only lists votes of at least
    // 5,000 ZK, and the totals already include it
    const reloaded = { ...proposal, forVotes: '1100' }
    expect(withOwnVote(reloaded, { vote, indexedAfter: proposal })).toBe(
      reloaded
    )
  })

  test('keeps counting it if the indexer never caught up', () => {
    // Reloaded data from before the indexer had the vote can't include it
    const reloaded = { ...proposal }
    expect(withOwnVote(reloaded, { vote }).forVotes).toBe('1100')
  })
})

describe('withOwnVote on a ZIP', () => {
  const COUNCIL = '0x00000000000000000000000000000000000000dd'
  const VETO = ZkProtocolUpgradeVetoGovernor.address
  const zip = {
    ...proposal,
    governor: COUNCIL,
    optimistic: true,
    forVotes: '1000000000000000000',
    vetoVotes: '0',
    councilVotes: [],
  } as unknown as EnhancedProposalWithVotes

  test('adds a veto to the veto votes, not the council’s', () => {
    const vetoing = { ...zip, stage: 'veto' as const }
    const vote = ownVoteFromReceipt([vetoLog(VETO, BigInt(7))], vetoing, VETO)!
    const shown = withOwnVote(vetoing, { vote })
    expect(shown.vetoVotes).toBe('100')
    expect(shown.againstVotes).toBe('0')
    expect(shown.votes[0].voter).toBe(VOTER)
    expect(shown.didntVote).toEqual([])
  })

  test('adds a council member’s vote to the council’s', () => {
    const voting = { ...zip, stage: 'council' as const }
    const vote = ownVoteFromReceipt(
      [voteCastLog(COUNCIL, BigInt(7))],
      voting,
      COUNCIL
    )!
    const shown = withOwnVote(voting, { vote })
    expect(shown.forVotes).toBe('1000000000000000100')
    expect(shown.councilVotes[0].voter).toBe(VOTER)
    expect(shown.votes).toEqual([])
  })

  test('ignores a council vote when reading a veto', () => {
    expect(
      ownVoteFromReceipt([voteCastLog(COUNCIL, BigInt(7))], zip, VETO)
    ).toBeUndefined()
  })
})

/** A veto: a vote against */
function vetoLog(address: string, proposalId: bigint): Log {
  const log = voteCastLog(address, proposalId)
  return {
    ...log,
    data: encodeAbiParameters(
      [
        { type: 'uint256' },
        { type: 'uint8' },
        { type: 'uint256' },
        { type: 'string' },
      ],
      [proposalId, 0, BigInt(100), '']
    ),
  }
}
