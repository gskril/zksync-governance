import { EnhancedProposalWithVotes } from 'indexer/types'

import { Typography } from '@/components/ui/typography'
import { bigintToFormattedString, getPercentageOfTotalVotes } from '@/lib/utils'

const FILL = {
  for: 'bg-brand-green/20',
  against: 'bg-brand-red/20',
  abstain: 'bg-zinc-500/20',
}

export function VoteBar({
  proposal,
  voteType,
}: {
  proposal: EnhancedProposalWithVotes
  voteType: keyof typeof FILL
}) {
  const votes = proposal[`${voteType}Votes`]
  return (
    <Bar
      progress={getPercentageOfTotalVotes(votes, proposal)}
      fill={FILL[voteType]}
      left={bigintToFormattedString(votes, { millions: true })}
      right={<span className="capitalize">{voteType}</span>}
    />
  )
}

export function Bar(props: {
  progress: number
  fill: string
  marker?: number
  left: React.ReactNode
  right: React.ReactNode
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
