# Indexer

This project indexes events from the three ZKsync governor smart contracts, the ZK
token's delegation events and the capped minters created by `ZkCappedMinterV2Factory`.
It is built on [evm-indexer](https://github.com/gskril/evm-indexer), which provides the
backfill, reorg handling and typed store. The HTTP API is a plain [Hono](https://hono.dev)
app, so every route lives in `src/api`.

## Endpoints

- `/proposals` - List of DAO proposals, optionally filtered by `?governor=0x...`
- `/proposals/:id` - Details for a specific proposal, including all votes
- `/delegates` - Paginated list of delegates with their recent voting history
- `/delegates/:address` - Details for a specific delegate
- `/minters` - The 100 most recent capped minters that have a minter assigned
- `/status` - Latest indexed block per chain
- `/ready` - 200 once the historical backfill is complete, 503 before that
- `/health` - 200 as soon as the server is up

## Local development

Clone this repo and install dependencies from the root directory:

```bash
pnpm install
```

Navigate to the `indexer` directory and set up your environment variables:

```bash
cd indexer
cp .env.example .env.local
```

Run the dev server:

```bash
pnpm dev
```

Open [http://localhost:42069](http://localhost:42069) in your browser and navigate to one of the endpoints listed above.

## Database

Without `DATABASE_URL`, data is written to an embedded PGlite database in `.data/pglite`
(override with `PGLITE_DIRECTORY`), so no setup is needed locally. Set `DATABASE_URL` to
use Postgres instead. `DATABASE_SCHEMA` selects the Postgres schema, which defaults to
`public`.

The indexer re-indexes from scratch when the schema or the contract configuration
changes. Set `buildId` in `indexer.config.ts` to force a re-index after changing handler
logic.

## Reference dumps

`END_BLOCK` stops every contract at a given block, which makes a run reproducible. The
dump script runs the indexer to that block and writes one JSON file per table, ordered by
primary key, plus a `_manifest.json` with row counts and checksums:

```bash
END_BLOCK=73116000 pnpm dump ./dumps/73116000
```

Two dumps taken at the same end block can be compared row by row. The script
reports missing, extra and changed rows per table, along with column and primary
key differences, and exits non-zero when anything differs:

```bash
pnpm compare ./dumps/reference ./dumps/73116000
```
