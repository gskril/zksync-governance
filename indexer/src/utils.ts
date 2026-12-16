import { type Tokens, marked } from 'marked'

import type { ReplaceBigInts, Stage, Status } from './types'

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

type Num = bigint | string
type ProposalTimes = {
  executedAtTimestamp: Num | null
  canceledAtTimestamp: Num | null
  queuedAtTimestamp: Num | null
  startTimestamp: Num
  endTimestamp: Num
}
type ProposalVotes = {
  forVotes: Num
  againstVotes: Num
  quorum: Num
}
/** Optimistic governance (ZIPs). `optimistic` is false, and the rest null, for other proposals. */
type ProposalVeto = {
  optimistic: boolean
  vetoStartTimestamp: Num | null
  vetoEndTimestamp: Num | null
  vetoVotes: Num | null
  vetoThreshold: Num | null
  guardianVetoedAtTimestamp: Num | null
  vetoOverriddenAtTimestamp: Num | null
}

/**
 * Where an optimistic proposal (a ZIP) is: voted on by the council, or open to a veto by delegates once
 * the council forwards it. `null` for other proposals, which have one vote.
 */
export function getPropStage(
  prop: Pick<ProposalVeto, 'optimistic' | 'vetoStartTimestamp'>
): Stage {
  if (!prop.optimistic) return null
  return prop.vetoStartTimestamp == null ? 'council' : 'veto'
}

// Accepts rows from the database (bigint) and API responses (strings).
// https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/governance/Governor.sol#L138
export function getPropStatus(
  prop: ProposalTimes & ProposalVotes & ProposalVeto
): Status {
  const now = BigInt(Math.floor(Date.now() / 1000))

  if (prop.executedAtTimestamp) return 'executed'
  if (prop.canceledAtTimestamp) return 'canceled'
  if (prop.queuedAtTimestamp) return 'queued'

  if (getPropStage(prop) === 'veto') return getVetoStatus(prop, now)

  if (BigInt(prop.startTimestamp) > now) return 'pending'

  const quorumReached = getPropQuorumReached(prop)

  // The council's vote passes as soon as enough members vote for it (its quorum is also its
  // super-quorum), and against votes can't stop it
  if (prop.optimistic) {
    if (quorumReached) return 'succeeded'
    if (BigInt(prop.endTimestamp) >= now) return 'active'
    return 'defeated'
  }

  if (BigInt(prop.endTimestamp) >= now) return 'active'

  const positiveVote = BigInt(prop.forVotes) > BigInt(prop.againstVotes)

  if (positiveVote && quorumReached) return 'succeeded'
  return 'defeated'
}

/**
 * A forwarded optimistic proposal passes unless vetoed: by veto votes reaching the threshold when the
 * veto period ends, or by the ZKsync Foundation (the guardian) right away. A Supermajority Governor
 * vote can override a veto after the veto period. `succeeded` means it can be queued.
 */
function getVetoStatus(prop: ProposalVeto, now: bigint): Status {
  const overridden = prop.vetoOverriddenAtTimestamp != null
  if (prop.guardianVetoedAtTimestamp != null && !overridden) return 'vetoed'

  if (BigInt(prop.vetoStartTimestamp!) > now) return 'pending'
  if (BigInt(prop.vetoEndTimestamp!) >= now) return 'active'

  if (isVetoThresholdReached(prop) && !overridden) return 'vetoed'
  return 'succeeded'
}

export function isVetoThresholdReached(
  prop: Pick<ProposalVeto, 'vetoVotes' | 'vetoThreshold'>
) {
  if (prop.vetoVotes == null || prop.vetoThreshold == null) return false
  return BigInt(prop.vetoVotes) >= BigInt(prop.vetoThreshold)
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
