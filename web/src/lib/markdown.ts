// Pages as markdown, for agents: denser than the HTML, with the votes and
// onchain actions. Served by the routes in `app/md` (see `proxy.ts`).
import type {
  EnhancedProposalSummary,
  EnhancedProposalWithVotes,
  GetDelegatesResponse,
} from 'indexer/types'
import { formatEther } from 'viem'

import type { Delegate } from './indexer'
import { seats, statusLabel, votingPeriod } from './optimistic'
import { getGovernorName, parseVotes } from './utils'

/** Known names and ENS names by lowercase address */
export type Names = Record<string, string | undefined>

type Urls = {
  /** This site, without a trailing slash */
  site: string
  /** The indexer, without a trailing slash */
  indexer: string
}

const SUPPORT = ['Against', 'For', 'Abstain']

export function homeMarkdown(
  proposals: EnhancedProposalSummary[],
  { site }: Pick<Urls, 'site'>
) {
  return lines(
    '# ZKsync Governance',
    '',
    `The ${proposals.length} proposals to ZKsync's governors, newest first. Each link has the full text, onchain actions and the larger votes. Votes are in ZK.`,
    '',
    "Protocol upgrades (ZIPs, on the Protocol Upgrade Council) are optimistic: council members vote on one first, in seats, then it passes unless delegates veto it. A ZIP's For column is the council's votes, and its Against column the delegates' vetoes in ZK.",
    '',
    `Delegates and their voting power: ${site}/delegates.md`,
    '',
    '| Proposal | Governor | Status | Voting ends | For | Against | Abstain |',
    '| --- | --- | --- | --- | --: | --: | --: |',
    ...proposals.map((p) =>
      row(
        `[${cell(p.title)}](${site}/proposal/${p.id}.md)`,
        getGovernorName(p.governor),
        statusLabel(p),
        date(votingPeriod(p).end),
        ...(p.optimistic
          ? [
              seats(p.forVotes),
              p.vetoVotes == null ? '' : `${zk(p.vetoVotes)} vetoed`,
              '',
            ]
          : [zk(p.forVotes), zk(p.againstVotes), zk(p.abstainVotes)])
      )
    )
  )
}

export function proposalMarkdown(
  p: EnhancedProposalWithVotes,
  { site, indexer }: Urls,
  names: Names = {}
) {
  const json = `${indexer}/proposals/${p.id}`
  const events = [
    ['Queued', p.queuedAtTimestamp],
    ['Executed', p.executedAtTimestamp],
    ['Canceled', p.canceledAtTimestamp],
  ] as const

  return lines(
    `# ${text(p.title)}`,
    '',
    `- Status: ${statusLabel(p)}`,
    `- Governor: ${getGovernorName(p.governor)} (${p.governor})`,
    `- Proposer: ${who(p.proposer, names)}`,
    `- Created: ${date(p.createdAtTimestamp)}`,
    ...(p.optimistic
      ? optimisticLines(p)
      : [
          `- Voting: ${date(p.startTimestamp)} to ${date(p.endTimestamp)}`,
          ...events.flatMap(([event, at]) =>
            at ? `- ${event}: ${date(at)}` : []
          ),
          `- Votes: ${zk(p.forVotes)} for, ${zk(p.againstVotes)} against, ${zk(p.abstainVotes)} abstain (ZK)`,
          `- Quorum: ${zk(p.quorum)} ZK of for votes, ${p.quorumReached ? 'reached' : 'not reached'}`,
        ]),
    `- Web: ${site}/proposal/${p.id}`,
    `- JSON: ${json}`,
    '',
    '## Onchain actions',
    '',
    ...p.targets.map((target, i) =>
      lines(
        `${i + 1}. Call ${target}${p.signatures[i] ? ` \`${p.signatures[i]}\`` : ''} with ${formatEther(BigInt(p.values[i] || '0'))} ETH and calldata:`,
        `   ${calldata(p.calldatas[i], json)}`
      )
    ),
    ...(p.optimistic
      ? [
          `## Council votes (${p.councilVotes.length})`,
          '',
          ...(p.councilVotes.length
            ? [
                '| Member | Vote | Reason |',
                '| --- | --- | --- |',
                ...p.councilVotes.map((v) =>
                  row(
                    cell(who(v.voter, names)),
                    SUPPORT[v.support],
                    cell(v.reason)
                  )
                ),
                '',
              ]
            : []),
        ]
      : []),
    `## ${p.optimistic ? 'Vetoes' : 'Votes'} of at least 5,000 ZK (${p.votes.length})`,
    '',
    ...(p.votes.length
      ? [
          '| Voter | Vote | ZK | Reason |',
          '| --- | --- | --: | --- |',
          ...p.votes.map((v) =>
            row(
              cell(who(v.voter, names)),
              p.optimistic ? 'Veto' : SUPPORT[v.support],
              zk(v.weight),
              cell(v.reason)
            )
          ),
          '',
        ]
      : []),
    '## Description',
    '',
    'Written by the proposer, as submitted onchain:',
    '',
    p.description
  )
}

export function delegatesMarkdown(
  delegates: GetDelegatesResponse,
  { site }: Pick<Urls, 'site'>,
  { offset = 0, names = {} }: { offset?: number; names?: Names } = {}
) {
  return lines(
    '# ZKsync Delegates',
    '',
    `Delegates by voting power, from rank ${offset + 1}. Each link has the delegate's votes. Add \`?page=2\` for the next ${delegates.length}, or \`?q=\` to search by address or name.`,
    '',
    '| Rank | Delegate | Voting power (ZK) |',
    '| --: | --- | --: |',
    ...delegates.map((d, i) =>
      row(
        String(offset + i + 1),
        `[${cell(who(d.address, names))}](${site}/delegates/${d.address}.md)`,
        zk(d.votes ?? '0')
      )
    )
  )
}

export function delegateMarkdown(
  d: Delegate,
  { site }: Pick<Urls, 'site'>,
  names: Names = {}
) {
  return lines(
    `# ${text(who(d.address, names))}`,
    '',
    `- Address: ${d.address}`,
    `- Voting power: ${zk(d.votes ?? '0')} ZK`,
    `- Delegates to: ${d.delegate ? who(d.delegate, names) : 'nobody'}`,
    `- Web: ${site}/delegates/${d.address}`,
    '',
    `## Votes (${d.voteCasts.length})`,
    '',
    ...(d.voteCasts.length
      ? [
          '| Proposal | Status | Vote | ZK | Reason |',
          '| --- | --- | --- | --: | --- |',
          ...d.voteCasts.map((v) =>
            row(
              `[${cell(v.proposal.title)}](${site}/proposal/${v.proposalId}.md)`,
              statusLabel(v.proposal),
              v.proposal.optimistic ? 'Veto' : SUPPORT[v.support],
              zk(v.weight),
              cell(v.reason)
            )
          ),
        ]
      : ['No votes yet.'])
  )
}

/**
 * A ZIP's council vote and veto period. It passes unless delegates veto it,
 * once enough council members vote for it.
 */
function optimisticLines(p: EnhancedProposalWithVotes) {
  const out = [
    '- Process: optimistic. Council members vote first, then it passes unless delegates veto it in the veto period. A Supermajority Governor vote can override a veto.',
    `- Council vote: ${date(p.startTimestamp)} to ${date(p.endTimestamp)}, ${seats(p.forVotes)} for of ${seats(p.quorum)} needed, ${seats(p.againstVotes)} against, ${seats(p.abstainVotes)} abstain`,
  ]
  if (p.stage !== 'veto') return out

  out.push(
    `- Veto period: ${date(p.vetoStartTimestamp!)} to ${date(p.vetoEndTimestamp!)}${p.vetoExtended ? ' (extended)' : ''}`,
    `- Vetoes: ${zk(p.vetoVotes ?? '0')} ZK of ${zk(p.vetoThreshold ?? '0')} ZK needed to veto${p.vetoExtensionThreshold && !p.vetoExtended ? `. ${zk(p.vetoExtensionThreshold)} ZK extends the veto period once` : ''}`
  )
  const events = [
    ['Vetoed by the ZKsync Foundation', p.guardianVetoedAtTimestamp],
    ['Veto overridden', p.vetoOverriddenAtTimestamp],
    ['Queued', p.queuedAtTimestamp],
    ['Executed', p.executedAtTimestamp],
    ['Canceled', p.canceledAtTimestamp],
  ] as const
  out.push(
    ...events.flatMap(([event, at]) => (at ? `- ${event}: ${date(at)}` : []))
  )
  for (const o of p.overrides) {
    out.push(
      `- Override vote: ${cell(o.title)} (${o.status}), proposal ${o.id}`
    )
  }
  return out
}

/** Long calldata (some is over 100 KB) is only useful decoded */
function calldata(data: string, json: string) {
  if (data.length <= 1000) return `\`${data}\``
  return `\`${data.slice(0, 10)}…\` (${(data.length - 2) / 2} bytes, in full at ${json})`
}

const lines = (...parts: string[]) => parts.join('\n') + '\n'
const row = (...cells: string[]) => `| ${cells.join(' | ')} |`
/**
 * User-supplied text on one line, with HTML (including `<https://…>`
 * autolinks) shown as text rather than rendered
 */
const text = (value: string) =>
  value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
/** Literal text that can't end a link or a table cell early */
export const cell = (value: string) => text(value).replace(/[\\[\]|]/g, '\\$&')
const who = (address: string, names: Names) => {
  const name = names[address.toLowerCase()]
  return name ? `${name} (${address})` : address
}
const zk = (votes: string) => parseVotes(votes).toLocaleString('en-US')
const date = (timestamp: string) =>
  `${new Date(Number(timestamp) * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`
