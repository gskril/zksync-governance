'use client'

// The proposal's votes, with the connected wallet's vote added as soon as its
// transaction confirms (`lib/own-vote.ts`). The indexer can take a few seconds
// to see it.
import type { EnhancedProposalWithVotes } from 'indexer/types'
import Link from 'next/link'
import { createContext, useContext, useRef, useState } from 'react'

import { ProposalVote } from '@/components/ProposalVote'
import { VoteBar } from '@/components/VoteBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Typography } from '@/components/ui/typography'
import { seats } from '@/lib/optimistic'
import { type OwnVote, type OwnVoteState, withOwnVote } from '@/lib/own-vote'
import {
  bigintToFormattedString,
  formatTimestamp,
  getQuorumProgress,
  parseVotes,
} from '@/lib/utils'

type Proposal = EnhancedProposalWithVotes

type OwnVoteContextValue = {
  /** The proposal, with the own vote counted until the page has it */
  proposal: Proposal
  /** Shows a confirmed vote right away */
  show: (vote: OwnVote) => void
  /** The indexer has reached the vote's block: the next data includes it */
  indexed: () => void
}

const OwnVoteContext = createContext<OwnVoteContextValue | null>(null)

export function OwnVoteProvider({
  proposal,
  children,
}: React.PropsWithChildren<{ proposal: Proposal }>) {
  const [state, setState] = useState<OwnVoteState>()
  // The data the page shows now, for `indexed()`
  const current = useRef(proposal)
  current.current = proposal

  const value: OwnVoteContextValue = {
    proposal: withOwnVote(proposal, state),
    show: (vote) => setState({ vote }),
    indexed: () =>
      setState((s) => s && { ...s, indexedAfter: current.current }),
  }
  return (
    <OwnVoteContext.Provider value={value}>{children}</OwnVoteContext.Provider>
  )
}

/** For components inside `OwnVoteProvider` */
export function useOwnVote() {
  const context = useContext(OwnVoteContext)
  if (!context) throw new Error('useOwnVote needs an OwnVoteProvider')
  return context
}

export function VotesCard() {
  const { proposal } = useOwnVote()
  // On a ZIP, delegates' votes are vetoes
  const vetoes = proposal.optimistic

  return (
    <Card
      className="sticky top-6 overflow-y-scroll rounded-xl shadow-custom-card lg:h-[calc(100svh-3rem)]"
      id="votes"
    >
      <VotingCardHeader />

      <hr />

      <Tabs defaultValue={proposal.stage === 'council' ? 'council' : 'voted'}>
        <div className="flex gap-4 items-center justify-between px-6 py-4 sticky top-0 bg-background border-b mb-4">
          <CardTitle>Voters</CardTitle>
          <TabsList className="rounded-full">
            {vetoes && (
              <TabsTrigger value="council" className="rounded-full">
                Council
              </TabsTrigger>
            )}
            <TabsTrigger value="voted" className="rounded-full">
              {vetoes ? 'Vetoed' : 'Voted'}
            </TabsTrigger>
            <TabsTrigger value="notVoted" className="rounded-full">
              {vetoes ? "Didn't veto" : "Didn't vote"}
            </TabsTrigger>
          </TabsList>
        </div>

        {vetoes && (
          <TabsContent value="council">
            <CardContent className="space-y-4">
              {proposal.councilVotes.length === 0 && (
                <Typography className="text-sm text-zinc-500">
                  No council member has voted yet.
                </Typography>
              )}
              {proposal.councilVotes.map((vote) => (
                <ProposalVote
                  key={vote.id}
                  vote={vote}
                  voter={vote.voter}
                  weight={vote.weight}
                  kind="council"
                />
              ))}
            </CardContent>
          </TabsContent>
        )}

        <TabsContent value="voted">
          <CardContent className="space-y-4">
            {proposal.votes.map((vote) => {
              return (
                <ProposalVote
                  key={vote.id}
                  vote={vote}
                  voter={vote.voter}
                  weight={vote.weight}
                  kind={vetoes ? 'veto' : undefined}
                />
              )
            })}
          </CardContent>
        </TabsContent>

        <TabsContent value="notVoted">
          <CardContent className="space-y-4">
            {proposal.didntVote.map(({ address, votes }) => {
              return (
                <ProposalVote
                  key={address}
                  voter={address}
                  weight={votes ?? '0'}
                />
              )
            })}
          </CardContent>
        </TabsContent>
      </Tabs>
    </Card>
  )
}

export function VotingCardHeader() {
  const { proposal } = useOwnVote()

  if (proposal.optimistic) return <OptimisticCardHeader />

  return (
    <CardHeader className="space-y-2">
      <CardTitle className="mb-4">Votes</CardTitle>

      <VoteBar proposal={proposal} voteType="for" />

      <VoteBar proposal={proposal} voteType="against" />

      {parseVotes(proposal.abstainVotes) > 0 && (
        <VoteBar proposal={proposal} voteType="abstain" />
      )}

      {/* Quorum bar */}
      <div className="relative overflow-hidden rounded bg-zinc-50">
        <div className="relative z-10 flex justify-between gap-2 p-2 text-sm capitalize leading-none">
          {(() => {
            const votesTowadsQuorum = BigInt(proposal.forVotes)
            const quorum = BigInt(proposal.quorum)

            if (votesTowadsQuorum >= quorum) {
              return (
                <>
                  <Typography className="font-medium">
                    {bigintToFormattedString(quorum)}
                  </Typography>
                  <Typography>Quorum Reached</Typography>
                </>
              )
            }

            return (
              <>
                <Typography className="font-medium">
                  {bigintToFormattedString(quorum - votesTowadsQuorum, {
                    millions: true,
                  })}
                </Typography>
                <Typography>Votes to Quorum</Typography>
              </>
            )
          })()}
        </div>

        <div
          className="absolute left-0 top-0 z-0 h-full rounded bg-brand-freedom-blue"
          style={{
            width: `${getQuorumProgress(proposal)}%`,
          }}
        />
      </div>
    </CardHeader>
  )
}

/** A ZIP: the council's vote, then the veto period */
function OptimisticCardHeader() {
  const { proposal } = useOwnVote()
  const quorum = BigInt(proposal.quorum)
  const forVotes = BigInt(proposal.forVotes)
  const others = [
    ['against', proposal.againstVotes],
    ['abstain', proposal.abstainVotes],
  ].filter(([, votes]) => BigInt(votes) > BigInt(0))

  return (
    <CardHeader className="space-y-4">
      <div className="space-y-2">
        <CardTitle className="mb-4">Council vote</CardTitle>

        <Bar progress={percent(forVotes, quorum)}>
          <Typography className="font-medium">
            {seats(proposal.forVotes)} for
          </Typography>
          <Typography>{seats(proposal.quorum)} to pass</Typography>
        </Bar>

        <Typography className="text-sm text-zinc-500">
          {others.length > 0 &&
            `${others.map(([type, votes]) => `${seats(votes)} ${type}`).join(', ')}. `}
          {councilText(proposal)}
        </Typography>
      </div>

      {proposal.stage === 'veto' && <VetoSection />}
    </CardHeader>
  )
}

/** Where the council's vote is, and what comes next */
function councilText(proposal: Proposal) {
  const at = (timestamp: string) =>
    formatTimestamp(timestamp, { includeTime: true })
  const next = 'Queueing it then opens a veto period for delegates.'
  if (proposal.stage === 'veto') return 'Passed.'
  switch (proposal.status) {
    case 'pending':
      return `Voting starts ${at(proposal.startTimestamp)}. It passes once members holding ${seats(proposal.quorum)} vote for it. ${next}`
    case 'active':
      return `Voting ends ${at(proposal.endTimestamp)}. It passes once members holding ${seats(proposal.quorum)} vote for it. ${next}`
    case 'succeeded':
      return `Passed. ${next}`
    case 'defeated':
      return `Didn't pass by ${at(proposal.endTimestamp)}.`
    case 'canceled':
      return 'Canceled by its proposer.'
    default:
      return ''
  }
}

function VetoSection() {
  const { proposal } = useOwnVote()
  const vetoVotes = BigInt(proposal.vetoVotes ?? 0)
  const threshold = BigInt(proposal.vetoThreshold ?? 0)
  const extension = proposal.vetoExtensionThreshold
  const end = proposal.vetoEndTimestamp!
  const notes: React.ReactNode[] = []

  if (proposal.vetoExtended) {
    notes.push(
      'Veto votes reached the extension threshold, so the veto period was extended once.'
    )
  }
  if (proposal.guardianVetoedAtTimestamp) {
    notes.push(
      `Vetoed by the ZKsync Foundation on ${formatTimestamp(proposal.guardianVetoedAtTimestamp)}.`
    )
  }
  if (proposal.vetoOverriddenAtTimestamp) {
    notes.push(
      `The veto was overridden by a Supermajority Governor vote on ${formatTimestamp(proposal.vetoOverriddenAtTimestamp)}.`
    )
  } else if (proposal.status === 'vetoed' && proposal.vetoOverrideDuration) {
    const until = BigInt(end) + BigInt(proposal.vetoOverrideDuration)
    notes.push(
      `Window for a Supermajority Governor vote to override the veto: until ${formatTimestamp(until.toString(), { includeTime: true })}.`
    )
  }

  return (
    <div className="space-y-2">
      <CardTitle className="mb-4">Veto period</CardTitle>

      <div className="relative overflow-hidden rounded bg-zinc-50">
        <div className="relative z-10 flex justify-between gap-2 p-2 text-sm leading-none">
          <Typography className="font-medium">
            {bigintToFormattedString(vetoVotes, { millions: true })} vetoed
          </Typography>
          <Typography>
            {vetoVotes >= threshold
              ? 'Veto threshold reached'
              : `${bigintToFormattedString(threshold - vetoVotes, { millions: true })} to veto`}
          </Typography>
        </div>
        <div
          className="absolute left-0 top-0 z-0 h-full rounded bg-brand-red/20"
          style={{ width: `${percent(vetoVotes, threshold)}%` }}
        />
        {extension && !proposal.vetoExtended && (
          // Where veto votes extend the veto period
          <div
            className="absolute top-0 z-10 h-full border-l border-dashed border-zinc-400"
            style={{ left: `${percent(BigInt(extension), threshold)}%` }}
            title={`${bigintToFormattedString(extension)} ZK of vetoes extend the veto period`}
          />
        )}
      </div>

      <Typography className="text-sm text-zinc-500">
        {proposal.status === 'pending' &&
          `Starts ${formatTimestamp(proposal.vetoStartTimestamp!, { includeTime: true })}, ends ${formatTimestamp(end, { includeTime: true })}. `}
        {proposal.status === 'active' &&
          `Ends ${formatTimestamp(end, { includeTime: true })}. `}
        {proposal.status !== 'pending' &&
          proposal.status !== 'active' &&
          !proposal.guardianVetoedAtTimestamp &&
          `Ended ${formatTimestamp(end, { includeTime: true })}.`}
        {(proposal.status === 'pending' || proposal.status === 'active') &&
          `It passes unless ${bigintToFormattedString(threshold)} ZK vetoes it${
            extension && !proposal.vetoExtended
              ? `, and ${bigintToFormattedString(extension)} ZK of vetoes extend the period once`
              : ''
          }.`}
      </Typography>

      {notes.map((note, i) => (
        <Typography key={i} className="text-sm text-zinc-500">
          {note}
        </Typography>
      ))}

      {proposal.overrides.map((override) => (
        <Typography key={override.id} className="text-sm">
          <Link
            href={`/proposal/${override.id}`}
            className="text-brand-primary underline"
          >
            Override vote: {override.title}
          </Link>{' '}
          ({override.status})
        </Typography>
      ))}
    </div>
  )
}

function Bar({
  progress,
  children,
}: React.PropsWithChildren<{ progress: number }>) {
  return (
    <div className="relative overflow-hidden rounded bg-zinc-50">
      <div className="relative z-10 flex justify-between gap-2 p-2 text-sm leading-none">
        {children}
      </div>
      <div
        className="absolute left-0 top-0 z-0 h-full rounded bg-brand-freedom-blue"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

/** `part` as a percentage of `whole`, at most 100 */
function percent(part: bigint, whole: bigint) {
  if (whole === BigInt(0)) return 0
  return Math.min(100, Number((part * BigInt(10_000)) / whole) / 100)
}
