'use server'

import { updateTag } from 'next/cache'

import { getIndexedBlock, tags } from './indexer'

const POLL_MS = 1000
const MAX_WAIT_MS = 30_000

/**
 * Waits up to 30 seconds for the indexer to reach a transaction's block, so a
 * refresh after it includes the transaction.
 */
async function waitForIndexer(blockNumber: string) {
  const deadline = Date.now() + MAX_WAIT_MS
  while (Date.now() < deadline) {
    const indexed = await getIndexedBlock()
    if (indexed !== undefined && indexed >= BigInt(blockNumber)) return
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
  }
}

const isBlockNumber = (value: string) => /^\d{1,20}$/.test(value)

/**
 * Refreshes a proposal and the list after a vote, queue or execute
 * transaction. `updateTag` makes Next re-render the current page in the
 * action's response, and the next visitor's request wait for fresh data.
 */
export async function refreshProposal(id: string, blockNumber: string) {
  if (!/^\d{1,78}$/.test(id) || !isBlockNumber(blockNumber)) return
  await waitForIndexer(blockNumber)
  updateTag(tags.proposal(id))
  updateTag(tags.proposals)
}

/** Refreshes delegates' voting power after a delegation */
export async function refreshDelegates(blockNumber: string) {
  if (!isBlockNumber(blockNumber)) return
  await waitForIndexer(blockNumber)
  updateTag(tags.delegates)
}
