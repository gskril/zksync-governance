import { type Tokens, marked } from 'marked'

import type { ReplaceBigInts, Status } from './types'

function getFirstHeadingToken(description: string) {
  const tokens = marked.lexer(description)
  return tokens.find(
    (token) => token.type === 'heading' && token.depth === 1
  ) as Tokens.Heading | undefined
}

export function getTitle(description: string) {
  const firstHeading = getFirstHeadingToken(description)
  return firstHeading?.text ?? description.slice(0, 60) + '...'
}

export function removeTitle(description: string) {
  const allTokens = marked.lexer(description)
  const firstHeadingToken = getFirstHeadingToken(description)

  const newTokens = []

  for (const token of allTokens) {
    if (
      token.type !== firstHeadingToken?.type ||
      token.depth !== firstHeadingToken?.depth ||
      token.text !== firstHeadingToken?.text
    ) {
      newTokens.push(token)
    }
  }

  return newTokens.map((token) => token.raw).join('')
}

// Extract the value of the "One Sentence Summary" row from the table at the beginning of proposals
export function getSummary(description: string) {
  const tokens = marked.lexer(description)
  const firstTableToken = tokens.find((token) => token.type === 'table') as
    | Tokens.Table
    | undefined

  if (!firstTableToken) {
    return null
  }

  const rows = firstTableToken.rows.map((row) =>
    row.map((cell) => cell.tokens as Tokens.Text[])
  )

  const oneSentenceSummaryRow = rows.find((row) => {
    const text = row[0]?.[0]?.text?.trim().replace(/[:|\t]/g, '') || ''
    return text === 'One Sentence Summary'
  })

  if (!oneSentenceSummaryRow) {
    return null
  }

  return oneSentenceSummaryRow[1]?.map((cell) => cell.text).join('') ?? null
}

type ProposalTimes = {
  executedAtTimestamp: bigint | string | null
  canceledAtTimestamp: bigint | string | null
  queuedAtTimestamp: bigint | string | null
  startTimestamp: bigint | string
  endTimestamp: bigint | string
}
type ProposalVotes = {
  forVotes: bigint | string
  againstVotes: bigint | string
  quorum: bigint | string
}

// Accepts rows from the database (bigint) and API responses (strings).
// https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/governance/Governor.sol#L138
export function getPropStatus(prop: ProposalTimes & ProposalVotes): Status {
  const currentTimestamp = BigInt(Math.floor(Date.now() / 1000))

  if (prop.executedAtTimestamp) return 'executed'
  if (prop.canceledAtTimestamp) return 'canceled'
  if (prop.queuedAtTimestamp) return 'queued'
  if (BigInt(prop.startTimestamp) > currentTimestamp) return 'pending'
  if (BigInt(prop.endTimestamp) >= currentTimestamp) return 'active'

  const quorumReached = getPropQuorumReached(prop)
  const positiveVote = BigInt(prop.forVotes) > BigInt(prop.againstVotes)

  if (positiveVote && quorumReached) return 'succeeded'
  return 'defeated'
}

export function getPropQuorumReached(prop: ProposalVotes) {
  return BigInt(prop.forVotes) >= BigInt(prop.quorum)
}

/** Converts bigints to strings for JSON responses. */
export function toJson<T>(value: T): ReplaceBigInts<T> {
  return JSON.parse(
    JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) : v))
  )
}
