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

function OptimisticCardHeader() {
  const { proposal: p } = useOwnVote()
  const others = (['against', 'abstain'] as const)
    .filter((type) => BigInt(p[`${type}Votes`]) > BigInt(0))
    .map((type) => `${seats(p[`${type}Votes`])} ${type}. `)

  return (
    <CardHeader className="space-y-4">
      <div className="space-y-2">
        <CardTitle className="mb-4">Council vote</CardTitle>
        <Bar
          progress={percent(p.forVotes, p.quorum)}
          fill="bg-brand-freedom-blue"
          left={`${seats(p.forVotes)} for`}
          right={`${seats(p.quorum)} to pass`}
        />
        <Note>
          {others}
          {councilText(p)}
        </Note>
      </div>

      {p.stage === 'veto' && <VetoSection />}
    </CardHeader>
  )
}

function councilText(p: Proposal) {
  const at = (t: string) => formatTimestamp(t, { includeTime: true })
  const rule = `It passes once members holding ${seats(p.quorum)} vote for it. Queueing it then opens a veto period for delegates.`
  if (p.stage === 'veto') return 'Passed.'
  if (p.status === 'pending')
    return `Voting starts ${at(p.startTimestamp)}. ${rule}`
  if (p.status === 'active') return `Voting ends ${at(p.endTimestamp)}. ${rule}`
  if (p.status === 'succeeded') return `Passed. ${rule}`
  if (p.status === 'defeated') return `Didn't pass by ${at(p.endTimestamp)}.`
  if (p.status === 'canceled') return 'Canceled by its proposer.'
}

function VetoSection() {
  const { proposal: p } = useOwnVote()
  const at = (t: string | bigint) =>
    formatTimestamp(t.toString(), { includeTime: true })
  const zk = (votes: string | bigint) =>
    bigintToFormattedString(votes, { millions: true })
  const votes = BigInt(p.vetoVotes ?? 0)
  const threshold = BigInt(p.vetoThreshold!)
  const end = p.vetoEndTimestamp!
  const extension = !p.vetoExtended && p.vetoExtensionThreshold
  const open = p.status === 'pending' || p.status === 'active'

  const notes = [
    p.status === 'pending' && `Starts ${at(p.vetoStartTimestamp!)}.`,
    !p.guardianVetoedAtTimestamp && `${open ? 'Ends' : 'Ended'} ${at(end)}.`,
    open &&
      `It passes unless ${zk(threshold)} ZK vetoes it${extension ? `, and ${zk(extension)} ZK of vetoes extend the period once` : ''}.`,
    p.vetoExtended &&
      'Vetoes reached the extension threshold, so the period was extended.',
    p.guardianVetoedAtTimestamp &&
      `Vetoed by the ZKsync Foundation on ${at(p.guardianVetoedAtTimestamp)}.`,
    p.vetoOverriddenAtTimestamp
      ? `Veto overridden by a Supermajority Governor vote on ${at(p.vetoOverriddenAtTimestamp)}.`
      : p.status === 'vetoed' &&
        `A Supermajority Governor vote can override the veto until ${at(BigInt(end) + BigInt(p.vetoOverrideDuration!))}.`,
  ].filter(Boolean)

  return (
    <div className="space-y-2">
      <CardTitle className="mb-4">Veto period</CardTitle>
      <Bar
        progress={percent(votes, threshold)}
        fill="bg-brand-red/20"
        marker={extension ? percent(extension, threshold) : undefined}
        left={`${zk(votes)} vetoed`}
        right={
          votes >= threshold
            ? 'Veto threshold reached'
            : `${zk(threshold - votes)} to veto`
        }
      />
      <Note>{notes.join(' ')}</Note>
      {p.overrides.map((o) => (
        <Typography key={o.id} className="text-sm">
          <Link
            href={`/proposal/${o.id}`}
            className="text-brand-primary underline"
          >
            Override vote: {o.title}
          </Link>{' '}
          ({o.status})
        </Typography>
      ))}
    </div>
  )
}

function Bar(props: {
  progress: number
  fill: string
  marker?: number
  left: string
  right: string
}) {
  return (
    <div className="relative overflow-hidden rounded bg-zinc-50">
      <div className="relative z-10 flex justify-between gap-2 p-2 text-sm leading-none">
        <Typography className="font-medium">{props.left}</Typography>
        <Typography>{props.right}</Typography>
      </div>
      <div
        className={`absolute left-0 top-0 z-0 h-full rounded ${props.fill}`}
        style={{ width: `${props.progress}%` }}
      />
      {props.marker !== undefined && (
        <div
          className="absolute top-0 z-10 h-full border-l border-dashed border-zinc-400"
          style={{ left: `${props.marker}%` }}
        />
      )}
    </div>
  )
}

const Note = ({ children }: React.PropsWithChildren) => (
  <Typography className="text-sm text-zinc-500">{children}</Typography>
)

function percent(part: string | bigint, whole: string | bigint) {
  if (BigInt(whole) === BigInt(0)) return 0
  return Math.min(
    100,
    Number((BigInt(part) * BigInt(10_000)) / BigInt(whole)) / 100
  )
}
