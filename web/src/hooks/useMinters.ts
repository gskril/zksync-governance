import type { GetMintersResponse } from 'indexer/types'

import { env } from '@/lib/env'

export async function getMinters() {
  const response = await fetch(`${env.INDEXER_URL}/minters`)

  if (!response.ok) {
    throw new Error('Failed to fetch minters')
  }

  return (await response.json()) as GetMintersResponse
}
