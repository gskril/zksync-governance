// Diffs two dump directories produced by scripts/dump.ts, for example this
// indexer's tables against a Ponder reference at the same end block.
//
// usage: tsx scripts/compare.ts <reference-dir> <actual-dir>
// Exits 1 when the dumps differ.
import fs from 'node:fs'
import path from 'node:path'

const [referenceDir, actualDir] = process.argv.slice(2)
if (!referenceDir || !actualDir) {
  throw new Error('usage: tsx scripts/compare.ts <reference-dir> <actual-dir>')
}

const EXAMPLES = 5

type Manifest = {
  endBlock?: number
  tables: Record<string, { rows: number; primaryKey: string[]; columns: string[]; sha256: string }>
}
type Row = Record<string, unknown>

const readManifest = (dir: string): Manifest =>
  JSON.parse(fs.readFileSync(path.join(dir, '_manifest.json'), 'utf8'))
const readTable = (dir: string, table: string): Row[] =>
  JSON.parse(fs.readFileSync(path.join(dir, `${table}.json`), 'utf8'))

const reference = readManifest(referenceDir)
const actual = readManifest(actualDir)
const problems: string[] = []

if (reference.endBlock !== actual.endBlock) {
  problems.push(`end block differs: reference ${reference.endBlock}, actual ${actual.endBlock}`)
}

const tables = [...new Set([...Object.keys(reference.tables), ...Object.keys(actual.tables)])].sort()
console.log(`table                      reference   actual   result`)

for (const table of tables) {
  const refMeta = reference.tables[table]
  const actMeta = actual.tables[table]
  if (!refMeta || !actMeta) {
    problems.push(`table '${table}' exists only in ${refMeta ? 'the reference' : 'the actual dump'}`)
    console.log(`${table.padEnd(26)} ${String(refMeta?.rows ?? '-').padStart(9)} ${String(actMeta?.rows ?? '-').padStart(8)}   MISSING`)
    continue
  }

  const notes: string[] = []
  if (refMeta.columns.join(',') !== actMeta.columns.join(',')) {
    notes.push('columns differ')
    problems.push(`table '${table}' columns differ:\n  reference ${refMeta.columns.join(', ')}\n  actual    ${actMeta.columns.join(', ')}`)
  }
  if (refMeta.primaryKey.join(',') !== actMeta.primaryKey.join(',')) {
    notes.push('primary key differs')
    problems.push(`table '${table}' primary key differs: reference [${refMeta.primaryKey}], actual [${actMeta.primaryKey}]`)
  }

  if (refMeta.sha256 === actMeta.sha256 && notes.length === 0) {
    console.log(`${table.padEnd(26)} ${String(refMeta.rows).padStart(9)} ${String(actMeta.rows).padStart(8)}   identical`)
    continue
  }

  const pk = refMeta.primaryKey.length > 0 ? refMeta.primaryKey : refMeta.columns.map((c) => c.split(':')[0]!)
  const keyOf = (row: Row) => pk.map((c) => JSON.stringify(row[c])).join('\u0000')
  const refRows = new Map(readTable(referenceDir, table).map((r) => [keyOf(r), r]))
  const actRows = new Map(readTable(actualDir, table).map((r) => [keyOf(r), r]))

  const onlyReference = [...refRows.keys()].filter((k) => !actRows.has(k))
  const onlyActual = [...actRows.keys()].filter((k) => !refRows.has(k))
  const changed: Array<{ key: string; fields: string[] }> = []
  for (const [key, refRow] of refRows) {
    const actRow = actRows.get(key)
    if (!actRow) continue
    const fields = [...new Set([...Object.keys(refRow), ...Object.keys(actRow)])].filter(
      (f) => JSON.stringify(refRow[f]) !== JSON.stringify(actRow[f])
    )
    if (fields.length > 0) changed.push({ key, fields })
  }

  const summary = [
    onlyReference.length ? `${onlyReference.length} missing` : '',
    onlyActual.length ? `${onlyActual.length} extra` : '',
    changed.length ? `${changed.length} changed` : '',
    ...notes,
  ].filter(Boolean)
  console.log(
    `${table.padEnd(26)} ${String(refMeta.rows).padStart(9)} ${String(actMeta.rows).padStart(8)}   ${summary.join(', ') || 'row order differs only'}`
  )

  if (summary.length === 0) continue
  const detail = [`table '${table}': ${summary.join(', ')}`]
  for (const key of onlyReference.slice(0, EXAMPLES)) detail.push(`  only in reference: ${key.split('\u0000').join(' | ')}`)
  for (const key of onlyActual.slice(0, EXAMPLES)) detail.push(`  only in actual:    ${key.split('\u0000').join(' | ')}`)
  for (const { key, fields } of changed.slice(0, EXAMPLES)) {
    const refRow = refRows.get(key)!
    const actRow = actRows.get(key)!
    detail.push(`  differs at ${key.split('\u0000').join(' | ')}`)
    for (const f of fields) detail.push(`    ${f}: reference ${JSON.stringify(refRow[f])} vs actual ${JSON.stringify(actRow[f])}`)
  }
  problems.push(detail.join('\n'))
}

if (problems.length === 0) {
  console.log('\nThe dumps are identical.')
  process.exit(0)
}

console.log(`\n${problems.length} difference${problems.length === 1 ? '' : 's'}:\n`)
for (const p of problems) console.log(`${p}\n`)
process.exit(1)
