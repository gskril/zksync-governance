import { councilMemberNames, delegateNames } from 'shared'

import { proposalProfile } from '@/lib/cache'
import { getProposal } from '@/lib/indexer'
import { proposalMarkdown } from '@/lib/markdown'
import { markdownResponse, urls } from '@/lib/markdown-response'
import { getName } from '@/lib/names'

// `/proposal/<id>.md`, and `/proposal/<id>` for clients that prefer markdown
// (rewritten here by `proxy.ts`)
export async function GET(
  _: Request,
  { params }: RouteContext<'/md/proposal/[id]'>
) {
  const { id } = await params
  const proposal = await getProposal(id)
  if (!proposal) return markdownResponse(proposal, proposalProfile(proposal))

  // Voters' known names; ENS only for the proposer, to keep this fast
  const proposer = await getName(proposal.proposer)
  const names: Record<string, string | undefined> = {
    ...delegateNames,
    ...(proposal.optimistic ? councilMemberNames : {}),
  }
  if (proposer) names[proposal.proposer.toLowerCase()] = proposer
  return markdownResponse(
    proposalMarkdown(proposal, urls, names),
    proposalProfile(proposal)
  )
}
