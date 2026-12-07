import { connection } from 'next/server'

import { proposalsProfile } from '@/lib/cache'
import { getProposals } from '@/lib/indexer'
import { homeMarkdown } from '@/lib/markdown'
import { markdownResponse, urls } from '@/lib/markdown-response'

// The home page as markdown, for clients whose `Accept` header prefers it
// (`proxy.ts`): every proposal, linking to each one's markdown
export async function GET() {
  // Rendered per request, so the build doesn't need the indexer. The CDN
  // caches it for as long as `Cache-Control` says.
  await connection()
  const proposals = await getProposals()
  return markdownResponse(
    proposals && homeMarkdown(proposals, urls),
    proposalsProfile(proposals)
  )
}
