import type { Minter } from 'indexer/types'

import { env } from '@/lib/env'

export async function getMinters() {
  const response = await fetch(`${env.PONDER_URL}/minters`)

  if (!response.ok) {
    throw new Error('Failed to fetch minters')
  }

  const { totalCount, items } = (await response.json()) as {
    totalCount: number
    items: Minter[]
  }

  if (totalCount > 100) {
    console.warn(`Total minters is greater than 100: ${totalCount}`)
  }

  return items
}
