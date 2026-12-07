import { env } from './env'

const POLL_MS = 1000
const MAX_WAIT_MS = 30_000

/**
 * Waits in the browser, up to 30 seconds, for the indexer to reach a
 * transaction's block. Returns whether it did. Polling here rather than in a
 * server action keeps functions free, and keeps the server actions cheap.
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
    // Skips any CDN copy
    const res = await fetch(`${env.INDEXER_URL}/status?_=${Date.now()}`)
    const cursor = (await res.json())?.chains?.zkSync?.cursor
    if (typeof cursor === 'string' && /^\d+$/.test(cursor)) {
      return BigInt(cursor)
    }
  } catch {}
  return BigInt(-1)
}
