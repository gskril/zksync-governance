'use server'

import { updateTag } from 'next/cache'

import { tags } from './indexer'

// Called after a transaction, once the browser has seen the indexer reach its
// block (`wait-for-indexer.ts`). They only expire cache tags, so calling them
// without a transaction costs one indexer read each.

/**
 * Refreshes a proposal, the list, and delegates (whose pages list their
 * votes). `updateTag` makes Next re-render the current page in the action's
 * response.
 */
export async function revalidateProposal(id: string) {
  if (!/^\d{1,78}$/.test(id)) return
  updateTag(tags.proposal(id))
  updateTag(tags.proposals)
  updateTag(tags.delegates)
}

/** Refreshes delegates' voting power after a delegation */
export async function revalidateDelegates() {
  updateTag(tags.delegates)
}
