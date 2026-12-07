import type { NextRequest } from 'next/server'
import { delegateNames } from 'shared'

import { DELEGATES_PER_PAGE, getDelegates } from '@/lib/indexer'
import { delegatesMarkdown } from '@/lib/markdown'
import { markdownResponse, urls } from '@/lib/markdown-response'

// `/delegates.md?page=<n>&q=<search>`, the delegates by voting power. Takes
// the same query as the HTML page.
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams
  const page = Math.max(1, parseInt(query.get('page') ?? '1', 10) || 1)
  const delegates = await getDelegates(page, query.get('q') || undefined)
  const offset = (page - 1) * DELEGATES_PER_PAGE
  return markdownResponse(
    delegates &&
      delegatesMarkdown(delegates, urls, { offset, names: delegateNames }),
    delegates ? 'live' : 'retry'
  )
}
