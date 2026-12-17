import './CappedMinter'
import './Governor'
import './OptimisticGovernor'
import './Token'
import { app } from './api'
import { indexer } from './indexer'

const server = Bun.serve({
  port: Number(process.env.PORT ?? 42069),
  fetch: app.fetch,
})
console.log(`API listening on ${server.url}`)

// Release this process's lease on shutdown so the next deploy can take over its tables.
process.on('SIGTERM', () => {
  void server.stop()
  void indexer.close().finally(() => process.exit(0))
})

// Exit non-zero on a fatal error (no usable RPC at boot, every RPC down for `rpcOutageMs`, a reorg
// deeper than finality) so Railway restarts the process. A 503 from /health alone doesn't trigger a
// restart at runtime. `done` resolves when a newer deploy of the same build takes over the tables:
// exit 0 so the on-failure restart policy doesn't bring this one back to take them again.
const die = (e: Error) => {
  console.error(`indexer failed: ${e.message}`)
  process.exit(1)
}
indexer.done.then(() => process.exit(0), die)
await indexer.start().catch(die)
