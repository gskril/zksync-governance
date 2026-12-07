import { isAddress } from 'viem'

import { getDelegate } from '@/lib/indexer'
import { delegateMarkdown } from '@/lib/markdown'
import { markdownResponse, urls } from '@/lib/markdown-response'
import { getName } from '@/lib/names'

// `/delegates/<address>.md`, a delegate's voting power and votes
export async function GET(
  _: Request,
  { params }: RouteContext<'/md/delegates/[address]'>
) {
  const { address } = await params
  const delegate = isAddress(address) ? await getDelegate(address) : null
  if (!delegate) return markdownResponse(delegate, 'retry')

  const name = await getName(delegate.address)
  return markdownResponse(
    delegateMarkdown(delegate, urls, {
      [delegate.address.toLowerCase()]: name,
    }),
    'live'
  )
}
