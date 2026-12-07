# Web

The frontend for the [indexer](../indexer/README.md). It lists ZKsync's governance proposals and delegates, and lets you vote, queue and execute proposals, delegate, and create proposals.

It's a [Next.js](https://nextjs.org) 16 app (App Router, Turbopack, [Cache Components](https://nextjs.org/docs/app/getting-started/caching)) deployed on Vercel.

## How it works

- **Data** comes from the indexer on the server, through `src/lib/indexer.ts`. Every read is typed, times out after 3 seconds, and is cached with `'use cache'`. Each returns the data, `null` for a 404, or `undefined` if the indexer couldn't be reached.
- **Caching.** Lifetimes are in `src/lib/cache.ts`:
  - Pending and active proposals aren't cached, so voters see their votes as soon as the indexer has them.
  - Finished proposals (executed, canceled, or defeated more than an hour ago) can't change, so they're cached for a day.
  - Everything else, including the proposal list, is refreshed every 60 seconds and never served more than 5 minutes old.
  - A failed indexer read is retried after 10 seconds, so the build never depends on the indexer, and an outage doesn't leave empty pages behind.
- **Pages per URL.** Proposal and delegate pages are rendered on their first visit (behind the `loading.tsx` shell) and cached from then on. Server reads skip the indexer's CDN, since Next caches them itself.
- **After a transaction.** After a vote, queue, execute or delegation, the browser waits up to 30 seconds for the indexer to reach the transaction's block (`src/lib/wait-for-indexer.ts`). It then calls a server action (`src/lib/actions.ts`) that reads the receipt from ZKsync and expires the cache tags of the proposal and delegates its logs name, and reloads the page. A vote shows on the page as soon as it confirms, taken from the governor's `VoteCast` log in the receipt (`src/lib/own-vote.ts`). It stays counted until the page has data read after the indexer reached the vote's block.
- **Wallets** use [wagmi](https://wagmi.sh) and [RainbowKit](https://rainbowkit.com). Transactions only ever cost gas: no write sends ETH.
- **Markdown for agents.** Every data page has a markdown version, built in `src/lib/markdown.ts`:

  | URL | Contents |
  | --- | --- |
  | `/proposal/<id>.md` | One proposal: details, actions, votes of at least 5,000 ZK, and description |
  | `/delegates.md?page=<n>&q=<search>` | Delegates by voting power, 50 per page |
  | `/delegates/<address>.md` | One delegate and their votes |

  `src/proxy.ts` also serves them at `/proposal/<id>`, `/delegates` and `/delegates/<address>`, and every proposal at `/`, when the `Accept` header names `text/markdown` with a quality at least as high as HTML's, as Claude Code's does (wildcards alone get HTML). AI assistants fetching a page for a person (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) send browser-like `Accept` headers, so they're redirected to the page's `.md` URL instead (`/index.md` for the home page). It's a redirect, not a rewrite, because Vercel's CDN keys its cache on the requested URL and `Accept`, not the user agent; the redirect is never cached. Search and training crawlers keep getting HTML. These responses send `Vary: Accept` and `X-Robots-Tag: noindex`; Vercel's CDN keys its cache on `Accept`, so each variant is cached separately. HTML pages link to their markdown with `<link rel="alternate" type="text/markdown">`. The proxy also 404s malformed proposal ids and delegate addresses before the page starts streaming.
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
There's nothing to purge on deploy: every deploy starts with a fresh cache.
