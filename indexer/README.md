# Indexer

Indexes the three ZKsync governor contracts, the ZK token's delegation events and the capped minters, and serves the API the web app reads. Built on [evm-indexer-t3](https://github.com/gskril/evm-indexer-t3) and runs on Bun.

## Endpoints

- `/proposals`: all DAO proposals, newest first (`?governor=0x…` to filter)
- `/proposals/:id`: one proposal, with votes of at least 5,000 ZK and the top-50 delegates who didn't vote
- `/delegates`: paginated delegates with their votes on the latest 5 proposals (`limit`, `offset`, `q` = address, ENS name or known delegate name)
- `/delegates/:address`: one delegate and their full voting history
- `/minters`: capped minters with a minter set, newest first
- `/health`, `/ready`, `/status`: indexer health. `/ready` returns 200 once the data is caught up to the chain head.

Data endpoints return 503 until the first sync reaches the chain head.

## Layout

- `src/schema.ts`: tables. The response types in `src/types.ts` derive from it.
- `src/indexer.ts`: chain and contract config
- `src/Governor.ts`, `src/Token.ts`, `src/CappedMinter.ts`: event handlers
- `src/api/`: HTTP routes (Hono) reading the tables through a typed Kysely instance (`indexer.db`)
- `scripts/compare.ts`: diffs this API against another deployment (used to verify the migration from Ponder)

The web app imports `indexer/types` and `indexer/utils`, which `bun run build` compiles into `dist/` (it runs on `bun install`).

## Local development

Install dependencies from the repository root, then set up the environment:

```bash
bun install
cd indexer
cp .env.example .env.local
bun dev
```

Without `DATABASE_URL`, data goes to a SQLite file (`indexer.db`). A full sync from the contracts' deploy blocks takes a while; set `START_BACK=20000` to index only the latest 20k blocks (proposals created before that won't exist).

Open [http://localhost:42069/proposals](http://localhost:42069/proposals).

## Deploying (Railway)

- Start command: `cd indexer && bun src/index.ts` (run directly so SIGTERM reaches the process and it hands over its tables cleanly)
- Healthcheck path: `/ready`, for zero-downtime deploys. A new deploy builds its own tables while the previous one keeps serving, and takes over once it has caught up.
- `DATABASE_URL`: Postgres. Tables and views go in the `indexer` schema (override with `INDEXER_DB_SCHEMA`), so the database can be shared with other services.
- `ZKSYNC_RPC_URL`, `ZKSYNC_RPC_URL_FALLBACK`, `ZKSYNC_WS_URL`, `ETH_RPC_URL`: see `.env.example`. The public zkSync RPC is always the last fallback.

A deploy with changed handlers or schema reindexes into new tables. Bump `version` in `src/indexer.ts` when only `src/utils.ts` or the ABIs change: the build id can't see imported helpers.
