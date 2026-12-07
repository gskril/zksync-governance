import { env } from './env'

const POLL_MS = 1000
const MAX_WAIT_MS = 30_000
const REQUEST_TIMEOUT_MS = 5000

/**
 * Waits in the browser, up to 30 seconds, for the indexer to reach a
 * transaction's block. Returns whether it did. Polling here rather than in a
 * server action keeps functions free.
 */
export async function waitForIndexer(blockNumber: bigint) {
  const deadline = Date.now() + MAX_WAIT_MS
  while (Date.now() < deadline) {
    if ((await indexedBlock()) >= blockNumber) return true
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
  }
  return false
}

/** The last ZKsync block the indexer has processed, or -1 if unknown */
async function indexedBlock() {
  try {
    // Skips any CDN copy; a stalled request gives up after 5 seconds
    const res = await fetch(`${env.INDEXER_URL}/status?_=${Date.now()}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    const cursor = (await res.json())?.chains?.zkSync?.cursor
    if (typeof cursor === 'string' && /^\d+$/.test(cursor)) {
      return BigInt(cursor)
    }
  } catch {}
  return BigInt(-1)
}

/**
 * After a transaction: waits for the indexer, expires the server's cache for
 * what the transaction changed, and loads the page again. `onIndexed` runs
 * once the indexer has the block, before the reload.
 */
export async function refreshAfter(
  receipt: { blockNumber: bigint; transactionHash: string },
  revalidate: (hash: string) => Promise<void>,
  refresh: () => void,
  onIndexed?: () => void
) {
  if (await waitForIndexer(receipt.blockNumber)) onIndexed?.()
  await revalidate(receipt.transactionHash)
  refresh()
}
