'use client'

import { useQuery } from '@tanstack/react-query'

import { env } from '@/lib/env'

const url = new URL('/status', env.INDEXER_URL).toString()

export function IndexerStatus() {
  const { data } = useQuery({
    queryKey: ['indexer-status'],
    refetchInterval: 30_000,
    queryFn: async () => {
      try {
        const res = await fetch(url)
        const json = (await res.json()) as {
          ready: boolean
          chains: {
            zkSync?: { cursor: string; head: string | null; ready: boolean }
          }
        }
        return { isReady: json.ready, status: json.chains.zkSync ?? null }
      } catch (error) {
        console.error('Failed to fetch indexer status', error)
        return { isReady: false, status: null }
      }
    },
  })

  const { isReady, status } = data ?? {}

  if (!status && isReady === false) {
    return (
      <div className="w-full bg-brand-primary/5 p-2 text-center text-sm">
        <span>Indexer is having issues. Please try again later.</span>
      </div>
    )
  }

  if (status && !isReady) {
    return (
      <div className="w-full bg-brand-primary/5 p-2 text-center text-sm">
        <span>
          Data is being indexed... Currently at block{' '}
          {Number(status.cursor).toLocaleString('en-US')}
          {status.head
            ? ` of ${Number(status.head).toLocaleString('en-US')}`
            : ''}
        </span>
      </div>
    )
  }
}
