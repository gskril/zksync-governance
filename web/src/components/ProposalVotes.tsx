'use client'

// The proposal's votes, with the connected wallet's vote added as soon as its
// transaction confirms. The indexer can take a few seconds to see it, and the
// page only refreshes once it has (`refreshProposal`).
import type { EnhancedProposalWithVotes } from 'indexer/types'
import { createContext, useContext, useState } from 'react'

import { ProposalVote } from '@/components/ProposalVote'
import { VoteBar } from '@/components/VoteBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Typography } from '@/components/ui/typography'
import {
  bigintToFormattedString,
  getQuorumProgress,
  parseVotes,
} from '@/lib/utils'

type Proposal = EnhancedProposalWithVotes
type Vote = Proposal['votes'][number]

/** A confirmed vote, from the transaction receipt and the vote form */
export type OwnVote = Pick<
  Vote,
  'voter' | 'support' | 'weight' | 'reason' | 'transaction' | 'timestamp'
>

const OwnVoteContext = createContext<{
  vote?: OwnVote
  setVote: (vote: OwnVote) => void
}>({ setVote: () => {} })

export function OwnVoteProvider({ children }: React.PropsWithChildren) {
  const [vote, setVote] = useState<OwnVote>()
  return (
    <OwnVoteContext.Provider value={{ vote, setVote }}>
      {children}
    </OwnVoteContext.Provider>
  )
}

/** Shows a confirmed vote right away */
export function useShowOwnVote() {
  return useContext(OwnVoteContext).setVote
}

const TOTALS = ['againstVotes', 'forVotes', 'abstainVotes'] as const

/** The proposal with the own vote counted, until the indexer has it */
export function withOwnVote(proposal: Proposal, vote?: OwnVote): Proposal {
  const voter = vote?.voter.toLowerCase()
  if (!vote || proposal.votes.some((v) => v.voter.toLowerCase() === voter)) {
    return proposal
  }

  const total = TOTALS[vote.support]
  return {
    ...proposal,
    [total]: (BigInt(proposal[total]) + BigInt(vote.weight)).toString(),
    votes: [
      {
        ...vote,
        id: vote.transaction,
        proposalId: proposal.id,
        proposalStartTimestamp: proposal.startTimestamp,
      },
      ...proposal.votes,
    ],
    didntVote: proposal.didntVote.filter(
      (account) => account.address.toLowerCase() !== voter
    ),
  }
}

function useProposal(proposal: Proposal) {
  return withOwnVote(proposal, useContext(OwnVoteContext).vote)
}

export function VotesCard(props: { proposal: Proposal }) {
  const proposal = useProposal(props.proposal)

  return (
    <Card
      className="sticky top-6 overflow-y-scroll rounded-xl shadow-custom-card lg:h-[calc(100svh-3rem)]"
      id="votes"
    >
      <VotingCardHeader proposal={proposal} />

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

export function VotingCardHeader(props: { proposal: Proposal }) {
  const proposal = useProposal(props.proposal)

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
