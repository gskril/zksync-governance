'use client'

// The proposal's votes, with the connected wallet's vote added as soon as its
// transaction confirms (`lib/own-vote.ts`). The indexer can take a few seconds
// to see it.
import type { EnhancedProposalWithVotes } from 'indexer/types'
import { createContext, useContext, useRef, useState } from 'react'

import { ProposalVote } from '@/components/ProposalVote'
import { VoteBar } from '@/components/VoteBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Typography } from '@/components/ui/typography'
import { type OwnVote, type OwnVoteState, withOwnVote } from '@/lib/own-vote'
import {
  bigintToFormattedString,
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

  return (
    <Card
      className="sticky top-6 overflow-y-scroll rounded-xl shadow-custom-card lg:h-[calc(100svh-3rem)]"
      id="votes"
    >
      <VotingCardHeader />

      <hr />

      <Tabs defaultValue="voted">
        <div className="flex gap-4 items-center justify-between px-6 py-4 sticky top-0 bg-background border-b mb-4">
          <CardTitle>Voters</CardTitle>
          <TabsList className="rounded-full">
            <TabsTrigger value="voted" className="rounded-full">
              Voted
            </TabsTrigger>
            <TabsTrigger value="notVoted" className="rounded-full">
              Didn't vote
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="voted">
          <CardContent className="space-y-4">
            {proposal.votes.map((vote) => {
              return (
                <ProposalVote
                  key={vote.id}
                  vote={vote}
                  voter={vote.voter}
                  weight={vote.weight}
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
