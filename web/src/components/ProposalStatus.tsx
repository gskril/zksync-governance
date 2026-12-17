import type { Stage, Status } from 'indexer/types'

import { statusLabel } from '@/lib/optimistic'
import { cn } from '@/lib/utils'

import { Badge, BadgeProps } from './ui/badge'

type Props = {
  proposal: { status: Status; stage?: Stage }
} & React.HTMLAttributes<HTMLDivElement>

export function ProposalStatus({ proposal, className }: Props) {
  let variant: BadgeProps['variant'] = 'primary'

  const successBadge: Status[] = ['succeeded', 'queued', 'executed']
  const failedBadge: Status[] = ['defeated', 'vetoed']

  if (successBadge.includes(proposal.status)) {
    variant = 'success'
  } else if (failedBadge.includes(proposal.status)) {
    variant = 'destructive'
  } else if (proposal.status === 'canceled') {
    variant = 'secondary'
  } else if (proposal.status === 'pending') {
    variant = 'warning'
  }

  return (
    <Badge variant={variant} className={cn('w-fit', className)}>
      {statusLabel(proposal).toUpperCase()}
    </Badge>
  )
}
