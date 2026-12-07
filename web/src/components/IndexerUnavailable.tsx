/** Shown in place of indexer data the server couldn't load */
export function IndexerUnavailable({ what }: { what: string }) {
  return (
    <div className="rounded-xl border p-6 text-center text-zinc-500 shadow-custom-card">
      Couldn&apos;t load {what} from the indexer. Try again in a few seconds.
    </div>
  )
}
