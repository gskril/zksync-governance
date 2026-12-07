# Web

The frontend for the [indexer](../indexer/README.md). It lists ZKsync's governance proposals and delegates, and lets you vote, queue and execute proposals, delegate, and create proposals.

It's a [Next.js](https://nextjs.org) 16 app (App Router, Turbopack, [Cache Components](https://nextjs.org/docs/app/getting-started/caching)) deployed on Vercel.

## How it works

- **Data** comes from the indexer on the server, through `src/lib/indexer.ts`. Every read is typed, times out after 3 seconds, and is cached with `'use cache'`. Each returns the data, `null` for a 404, or `undefined` if the indexer couldn't be reached.
- **Caching.** Lifetimes are in `src/lib/cache.ts`:
  - Pending and active proposals, and the list while one is, aren't cached. Voters see their votes as soon as the indexer has them.
  - Finished proposals (executed, canceled, defeated, expired) can't change, so they're cached for a day.
  - Everything else is refreshed every 60 seconds and never served more than 5 minutes old.
  - A failed indexer read is retried after 10 seconds, so the build never depends on the indexer, and an outage doesn't leave empty pages behind.
- **Pages per URL.** Proposal and delegate pages are rendered on their first visit (behind the `loading.tsx` shell) and cached from then on.
- **After a transaction.** After a vote, queue, execute or delegation, a server action (`src/lib/actions.ts`) waits up to 30 seconds for the indexer to reach the transaction's block, then refreshes the page with `updateTag`. A vote shows on the page as soon as it confirms, before the indexer has it (`src/components/ProposalVotes.tsx`).
- **Wallets** use [wagmi](https://wagmi.sh) and [RainbowKit](https://rainbowkit.com). Transactions only ever cost gas: no write sends ETH.
- **Markdown for agents.** Every data page has a markdown version, built in `src/lib/markdown.ts`:

  | URL | Contents |
  | --- | --- |
  | `/llms.txt` | Every proposal |
  | `/proposal/<id>.md` | One proposal: details, actions, votes and description |
  | `/delegates.md?page=<n>` | Delegates by voting power, 50 per page |
  | `/delegates/<address>.md` | One delegate and their votes |

  `src/proxy.ts` also serves them at `/`, `/proposal/<id>`, `/delegates` and `/delegates/<address>` when the `Accept` header prefers `text/markdown` to `text/html`, as Claude Code's does. These responses send `Vary: Accept`; Vercel's CDN caches each variant separately. HTML pages link to their markdown with `<link rel="alternate" type="text/markdown">`.
- **Search engines** get `/sitemap.xml` (every proposal), `/robots.txt`, and per-proposal titles, descriptions and link previews.

## Environment variables

| Variable | |
| --- | --- |
| `NEXT_PUBLIC_INDEXER_URL` | The indexer's public URL, e.g. `https://zksync-governance-indexer.up.railway.app` |
| `NEXT_PUBLIC_ZKSYNC_RPC_URL` | A ZKsync Era RPC URL |
| `NEXT_PUBLIC_ETH_RPC_URL` | A mainnet RPC URL (ENS names) |
| `NEXT_PUBLIC_WALLETCONNECT_ID` | A WalletConnect project id |
| `NEXT_PUBLIC_ZKSYNC_RPC_URL_FALLBACK`, `NEXT_PUBLIC_ETH_RPC_URL_FALLBACK` | Optional fallback RPCs |
| `NEXT_PUBLIC_BASE_URL` | This site's URL, for absolute links (sitemap, link previews, markdown). Optional on Vercel, which provides the production domain and preview URLs. |

## Local development

Install dependencies from the repository root:

```bash
bun install
```

Create `web/.env.local` with the variables above, then run the dev server:

```bash
cd web
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). To try the production build, which is where caching applies:

```bash
bun run build
bun run start
```

### Checks

```bash
bun run typecheck   # next typegen && tsc
bun run test        # unit tests (bun test)
```

CI also checks formatting (`bunx prettier --check "**/*.{ts,tsx}"` from the root) and builds with an unreachable indexer, to make sure the build never depends on it.

## Deploying (Vercel)

1. Import the repository and set the **root directory** to `web`. Vercel detects Next.js; the build command is `next build`.
2. Set the environment variables above, including `NEXT_PUBLIC_BASE_URL` for Production (e.g. `https://alt.vote.zknation.io`).
3. Server actions wait up to 30 seconds for the indexer after a transaction. Keep the functions' max duration above that (Vercel's default is).

There's nothing to purge on deploy: every deploy starts with a fresh cache.
