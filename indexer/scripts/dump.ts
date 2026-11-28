// Runs the indexer to END_BLOCK, then dumps every table to JSON in the same
// format as the Ponder reference dumps (numeric/bigint as strings, rows ordered
// by primary key, plus a _manifest.json with row counts and sha256 per table).
//
// usage: END_BLOCK=<block> tsx scripts/dump.ts <out-dir>
import '../src/env'

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { sql } from 'evm-indexer/orm'

import { indexer } from '../indexer.config'
import '../src/CappedMinter'
import '../src/Governor'
import '../src/Token'

const outDir = process.argv[2] ?? process.env.DUMP_DIR
if (!outDir) throw new Error('usage: END_BLOCK=<block> tsx scripts/dump.ts <out-dir>')
if (!process.env.END_BLOCK) throw new Error('END_BLOCK is required')

const schema = process.env.DATABASE_SCHEMA ?? 'public'
const t0 = Date.now()

await indexer.start()
await indexer.done()

type Row = Record<string, unknown>
const query = async <T = Row>(q: ReturnType<typeof sql>) =>
  ((await indexer.db.execute(q)) as unknown as { rows: T[] }).rows

fs.mkdirSync(outDir, { recursive: true })

const tables = (
  await query<{ table_name: string }>(
    sql`select table_name from information_schema.tables where table_schema = ${schema} and table_type = 'BASE TABLE' order by 1`
  )
).map((r) => r.table_name)

const manifest: {
  schema: string
  dumpedAt: string
  endBlock: number
  status: unknown
  tables: Record<string, unknown>
} = {
  schema,
  dumpedAt: new Date().toISOString(),
  endBlock: Number(process.env.END_BLOCK),
  status: indexer.status(),
  tables: {},
}

for (const t of tables.filter((t) => !t.startsWith('_'))) {
  const cols = await query<{ column_name: string; data_type: string }>(
    sql`select column_name, data_type from information_schema.columns where table_schema = ${schema} and table_name = ${t} order by ordinal_position`
  )
  const pk = (
    await query<{ attname: string }>(
      sql`select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = ${`"${schema}"."${t}"`}::regclass and i.indisprimary`
    )
  ).map((r) => r.attname)
  const select = cols
    .map((c) =>
      ['numeric', 'bigint', 'smallint'].includes(c.data_type)
        ? `"${c.column_name}"::text as "${c.column_name}"`
        : `"${c.column_name}"`
    )
    .join(', ')
  const orderBy = pk.map((p) => `"${p}"`).join(', ') || '1'
  const rows = await query(
    sql.raw(`select ${select} from "${schema}"."${t}" order by ${orderBy}`)
  )
  const json = JSON.stringify(rows, (_, v) =>
    typeof v === 'bigint' ? v.toString() : v
  )
  fs.writeFileSync(path.join(outDir, `${t}.json`), json)
  manifest.tables[t] = {
    rows: rows.length,
    primaryKey: pk,
    columns: cols.map((c) => `${c.column_name}:${c.data_type}`),
    sha256: crypto.createHash('sha256').update(json).digest('hex'),
  }
  console.log(t, rows.length)
}

fs.writeFileSync(
  path.join(outDir, '_manifest.json'),
  JSON.stringify(manifest, null, 1)
)
console.log(
  JSON.stringify(
    {
      seconds: (Date.now() - t0) / 1000,
      status: indexer.status(),
      state: indexer.state(),
    },
    null,
    1
  )
)

await indexer.stop()
process.exit(0)
