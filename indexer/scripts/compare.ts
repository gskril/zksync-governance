/**
 * Compares the API of two indexer deployments (e.g. the old Ponder service and this one).
 *
 *   OLD_URL=https://old.example.com NEW_URL=http://localhost:42069 bun scripts/compare.ts
 *
 * Event row ids are ignored: Ponder and evm-indexer format them differently.
 * Exits non-zero if anything differs.
 */
const OLD = process.env.OLD_URL
const NEW = process.env.NEW_URL ?? 'http://localhost:42069'
if (!OLD) throw new Error('set OLD_URL')

let diffs = 0
let checks = 0

async function get(base: string, path: string, init?: RequestInit) {
  const res = await fetch(base + path, init)
  if (!res.ok) throw new Error(`${base}${path}: HTTP ${res.status}`)
  return res.json()
}

/**
 * Drops event ids and sorts object keys so equal data compares equal. `coarse` also rounds big
 * integer strings to float precision: Ponder's relation queries return some uint256 values
 * (nested proposal ids and vote totals) rounded through a JS number.
 */
function normalize(v: unknown, coarse = false): unknown {
  if (Array.isArray(v)) return v.map((x) => normalize(x, coarse))
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v).sort()) {
      const x = (v as Record<string, unknown>)[k]
      if (k === 'id' && typeof x === 'string' && x.includes('-')) continue
      if (k === 'id' && typeof x === 'string' && /^[0-9a-f]{20,}$/.test(x))
        continue
      out[k] = normalize(x, coarse)
    }
    return out
  }
  if (typeof v === 'string' && /^0x[0-9a-fA-F]+$/.test(v))
    return v.toLowerCase()
  if (coarse && typeof v === 'string' && /^\d{16,}$/.test(v))
    return Number(v).toPrecision(15)
  return v
}

let roundingOnly = 0

function compare(label: string, a: unknown, b: unknown) {
  checks++
  const x = JSON.stringify(normalize(a))
  const y = JSON.stringify(normalize(b))
  if (x === y) return
  if (
    JSON.stringify(normalize(a, true)) === JSON.stringify(normalize(b, true))
  ) {
    roundingOnly++
    return
  }
  diffs++
  let i = 0
  while (i < x.length && x[i] === y[i]) i++
  console.log(
    `DIFF ${label}\n  old: …${x.slice(Math.max(0, i - 80), i + 120)}\n  new: …${y.slice(Math.max(0, i - 80), i + 120)}`
  )
}

const byKey = <T>(rows: T[], key: (r: T) => string) =>
  [...rows].sort((a, b) => key(a).localeCompare(key(b)))
const voteKey = (v: any) => `${v.proposalId}-${v.voter}-${v.transaction}`

// status is time-dependent and quorumReached derives from the compared fields; both are recomputed per request.
const stripDerived = ({ status: _s, ...rest }: any) => rest

// ---------------------------------------------------------------- proposals
const [oldProps, newProps] = await Promise.all([
  get(OLD, '/proposals'),
  get(NEW, '/proposals'),
])
compare('/proposals', oldProps.map(stripDerived), newProps.map(stripDerived))
console.log(`proposals: ${oldProps.length} old, ${newProps.length} new`)

for (const p of oldProps) {
  const [a, b] = await Promise.all([
    get(OLD, `/proposals/${p.id}`),
    get(NEW, `/proposals/${p.id}`),
  ])
  compare(
    `/proposals/${p.id}`,
    {
      ...stripDerived(a),
      votes: byKey(a.votes, voteKey),
      didntVote: byKey(a.didntVote, (d: any) => d.address),
    },
    {
      ...stripDerived(b),
      votes: byKey(b.votes, voteKey),
      didntVote: byKey(b.didntVote, (d: any) => d.address),
    }
  )
}

// ---------------------------------------------------------------- delegates
const pages = Number(process.env.DELEGATE_PAGES ?? 4)
const addresses: string[] = []
for (let page = 0; page < pages; page++) {
  const path = `/delegates?limit=50&offset=${page * 50}`
  const [a, b] = await Promise.all([get(OLD, path), get(NEW, path)])
  // Delegates with equal votes can come back in either order.
  const byAddress = (d: any) => d.address
  compare(path, byKey(a, byAddress), byKey(b, byAddress))
  addresses.push(...a.map((d: any) => d.address))
}

for (const address of addresses) {
  const [a, b] = await Promise.all([
    get(OLD, `/delegates/${address}`),
    get(NEW, `/delegates/${address}`),
  ])
  compare(
    `/delegates/${address}`,
    {
      ...a,
      voteCasts: byKey(a.voteCasts, voteKey).map((v: any) => ({
        ...v,
        proposal: stripDerived(v.proposal),
      })),
    },
    {
      ...b,
      voteCasts: byKey(b.voteCasts, voteKey).map((v: any) => ({
        ...v,
        proposal: stripDerived(v.proposal),
      })),
    }
  )
}

for (const q of ['L2BEAT', 'Cyfrin', addresses[3] ?? '']) {
  const path = `/delegates?q=${encodeURIComponent(q)}`
  compare(path, await get(OLD, path), await get(NEW, path))
}

// ---------------------------------------------------------------- minters (Ponder serves these over GraphQL)
const gql = await get(OLD, '/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `{ cappedMinters(limit: 100, orderBy: "createdAt", orderDirection: "desc", where: { minter_not: "0x0000000000000000000000000000000000000000" }) { items { address admin cap createdAt expirationTime minter mintable minted startTime } } }`,
  }),
})
const newMinters = await get(NEW, '/minters')
compare(
  '/minters',
  byKey(gql.data.cappedMinters.items, (m: any) => m.address),
  byKey(newMinters, (m: any) => m.address)
)

console.log(
  `${checks} checks: ${checks - diffs - roundingOnly} identical, ${roundingOnly} differ only by Ponder's float rounding, ${diffs} differ`
)
process.exit(diffs ? 1 : 0)
