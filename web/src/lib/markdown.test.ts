/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import type {
  EnhancedProposalSummary,
  EnhancedProposalWithVotes,
} from 'indexer/types'

import type { Delegate } from './indexer'
import {
  cell,
  delegateMarkdown,
  delegatesMarkdown,
  homeMarkdown,
  proposalMarkdown,
} from './markdown'

const urls = { site: 'https://vote.example', indexer: 'https://idx.example' }
const ZK = (n: number) => (BigInt(n) * BigInt(10) ** BigInt(18)).toString()
const VOTER = '0x00000000000000000000000000000000000000aa'

const summary = {
  id: '42',
  title: 'Fund [things] | more',
  governor: '0x76705327e682F2d96943280D99464Ab61219e34f',
  proposer: '0x00000000000000000000000000000000000000bb',
  status: 'executed',
  quorumReached: true,
  forVotes: ZK(1_500_000),
  againstVotes: ZK(2),
  abstainVotes: '0',
  quorum: ZK(1_000_000),
  createdAtTimestamp: '1700000000',
  startTimestamp: '1700000000',
  endTimestamp: '1700600000',
  queuedAtTimestamp: '1700700000',
  executedAtTimestamp: '1700800000',
  canceledAtTimestamp: null,
} as unknown as EnhancedProposalSummary

const proposal = {
  ...summary,
  description: '# Fund things\n\nWith a [link](https://x.example).',
  targets: [
    '0x00000000000000000000000000000000000000cc',
    '0x00000000000000000000000000000000000000dd',
  ],
  values: ['1000000000000000000', '0'],
  signatures: ['transfer(address,uint256)', ''],
  calldatas: ['0x1234', `0xa9059cbb${'00'.repeat(600)}`],
  votes: [
    {
      id: '1',
      voter: VOTER,
      support: 1,
      weight: ZK(1_500_000),
      reason: 'Yes | because\n[see] \\ this',
    },
  ],
  didntVote: [],
} as unknown as EnhancedProposalWithVotes

describe('cell', () => {
  test('escapes characters that end links and table cells', () => {
    expect(cell('a [b] | c \\ d')).toBe('a \\[b\\] \\| c \\\\ d')
  })

  test('shows HTML and autolinks as text', () => {
    expect(
      cell('<img src=x onerror=alert(1)> <https://evil.example> &amp;')
    ).toBe(
      '&lt;img src=x onerror=alert(1)&gt; &lt;https://evil.example&gt; &amp;amp;'
    )
  })

  test('keeps text on one line', () => {
    expect(cell('one\n\ntwo   three')).toBe('one two three')
  })
})

describe('homeMarkdown', () => {
  const md = homeMarkdown([summary], urls)

  test('links each proposal to its markdown, with the title escaped', () => {
    expect(md).toContain(
      '| [Fund \\[things\\] \\| more](https://vote.example/proposal/42.md) | Protocol Governor | executed | 2023-11-21 20:53 UTC | 1,500,000 | 2 | 0 |'
    )
  })

  test('points to the delegates', () => {
    expect(md).toContain('https://vote.example/delegates.md')
  })
})

describe('proposalMarkdown', () => {
  const md = proposalMarkdown(proposal, urls, { [VOTER]: 'Alice' })

  test('has the summary', () => {
    expect(md).toStartWith('# Fund [things] | more\n')
    expect(md).toContain('- Status: executed')
    expect(md).toContain('- Executed: 2023-11-24 04:26 UTC')
    expect(md).not.toContain('Canceled')
    expect(md).toContain('- Votes: 1,500,000 for, 2 against, 0 abstain (ZK)')
    expect(md).toContain('- Quorum: 1,000,000 ZK of for votes, reached')
  })

  test('lists actions, and shortens long calldata', () => {
    expect(md).toContain(
      '1. Call 0x00000000000000000000000000000000000000cc `transfer(address,uint256)` with 1 ETH and calldata:\n   `0x1234`'
    )
    expect(md).toContain(
      '`0xa9059cbb…` (604 bytes, in full at https://idx.example/proposals/42)'
    )
  })

  test('says which votes it lists', () => {
    expect(md).toContain('## Votes of at least 5,000 ZK (1)')
  })

  test('lists votes with names and escaped reasons', () => {
    expect(md).toContain(
      `| Alice (${VOTER}) | For | 1,500,000 | Yes \\| because \\[see\\] \\\\ this |`
    )
  })

  test('ends with the description, verbatim', () => {
    expect(md).toEndWith(
      `## Description\n\nWritten by the proposer, as submitted onchain:\n\n${proposal.description}\n`
    )
  })
})

describe('delegatesMarkdown', () => {
  test('ranks from the offset', () => {
    const md = delegatesMarkdown(
      [{ address: VOTER, votes: ZK(5), delegate: null, voteCasts: [] }],
      urls,
      { offset: 50, names: { [VOTER]: 'Alice' } }
    )
    expect(md).toContain(
      `| 51 | [Alice (${VOTER})](https://vote.example/delegates/${VOTER}.md) | 5 |`
    )
  })
})

describe('delegateMarkdown', () => {
  test('lists the delegate’s votes', () => {
    const delegate = {
      address: VOTER,
      votes: ZK(5),
      delegate: VOTER,
      voteCasts: [
        { ...proposal.votes[0], proposalId: '42', proposal: summary },
      ],
    } as unknown as Delegate
    const md = delegateMarkdown(delegate, urls, {})
    expect(md).toStartWith(`# ${VOTER}\n`)
    expect(md).toContain('- Voting power: 5 ZK')
    expect(md).toContain(
      '| [Fund \\[things\\] \\| more](https://vote.example/proposal/42.md) | executed | For | 1,500,000 |'
    )
  })
})

describe('a ZIP (optimistic proposal)', () => {
  const zip = {
    ...proposal,
    id: '43',
    title: 'Upgrade the protocol',
    governor: '0x5850cb2858e9c6CAE0EB9bD940531F6108b320fc',
    status: 'active',
    stage: 'veto',
    optimistic: true,
    forVotes: ZK(2),
    againstVotes: '0',
    quorum: ZK(2),
    queuedAtTimestamp: null,
    executedAtTimestamp: null,
    vetoStartTimestamp: '1700700000',
    vetoEndTimestamp: '1701100000',
    vetoExtended: false,
    vetoVotes: ZK(100_000_000),
    vetoThreshold: ZK(630_000_000),
    vetoExtensionThreshold: ZK(315_000_000),
    guardianVetoedAtTimestamp: null,
    vetoOverriddenAtTimestamp: null,
    votes: [
      {
        id: '2',
        voter: VOTER,
        support: 0,
        weight: ZK(100_000_000),
        reason: '',
      },
    ],
    councilVotes: [
      { id: '3', voter: VOTER, support: 1, weight: ZK(1), reason: 'LGTM' },
    ],
    overrides: [],
  } as unknown as EnhancedProposalWithVotes

  test('lists council seats and vetoes', () => {
    const md = homeMarkdown([zip], urls)
    expect(md).toContain(
      '| Protocol Upgrade Council | Veto period | 2023-11-27 15:46 UTC | 2 seats | 100,000,000 vetoed |  |'
    )
  })

  test('shows the council vote, veto period and vetoes', () => {
    const md = proposalMarkdown(zip, urls)
    expect(md).toContain('- Status: Veto period')
    expect(md).toContain('2 seats for of 2 seats needed')
    expect(md).toContain(
      '- Vetoes: 100,000,000 ZK of 630,000,000 ZK needed to veto. 315,000,000 ZK extends the veto period once'
    )
    expect(md).toContain('## Council votes (1)')
    expect(md).toContain('## Vetoes of at least 5,000 ZK (1)')
    expect(md).toContain('| Veto | 100,000,000 |')
    expect(md).not.toContain('- Quorum:')
  })
})
