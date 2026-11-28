import './env'

import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'

import { indexer } from '../indexer.config'
import './CappedMinter'
import './Governor'
import './Token'
import api from './api'

const port = Number(process.env.PORT ?? 42069)

const app = new Hono()
  .use(cors({ origin: '*', maxAge: 86400 }))
  .get('/health', (c) => c.text('', 200))
  .get('/ready', (c) => {
    if (indexer.isReady()) return c.text('', 200)
    return c.text('Historical indexing is not complete.', 503)
  })
  .get('/status', (c) => {
    // Ponder only lists chains that index contracts
    const status = Object.fromEntries(
      Object.entries(indexer.status()).filter(([, chain]) => chain.block)
    )
    return c.json(status)
  })
  .route('/', api)
  .onError((error, c) => {
    console.error(`Failed to handle ${c.req.method} ${c.req.path}`, error)
    return c.text(
      `${error.name}: ${error.message} while handling a '${c.req.method}' request to the route '${c.req.path}'`,
      500
    )
  })

await indexer.start()

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`Server listening on http://localhost:${port}`)
})

const shutdown = async () => {
  server.close()
  await indexer.stop()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
