'use server'

import { updateTag } from 'next/cache'

import { getIndexedBlock, tags } from './indexer'

const POLL_MS = 1000
const MAX_WAIT_MS = 15_000

/**
 * Refreshes a proposal after a vote, queue or execute transaction. Waits for
 * the indexer to reach the transaction's block first, so the refresh includes
 * it. Next re-renders the current page in the action's response.
 */
export async function refreshProposal(id: string, blockNumber: string) {
  if (!/^\d{1,78}$/.test(id) || !/^\d{1,20}$/.test(blockNumber)) return

  const deadline = Date.now() + MAX_WAIT_MS
  while (Date.now() < deadline) {
    const indexed = await getIndexedBlock()
    if (indexed !== undefined && indexed >= BigInt(blockNumber)) break
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
  }

  updateTag(tags.proposal(id))
  updateTag(tags.proposals)
}
