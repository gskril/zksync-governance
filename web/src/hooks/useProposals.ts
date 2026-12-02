import { useQuery } from '@tanstack/react-query'
import { EnhancedProposalSummary } from 'indexer/types'
import { Address } from 'viem'

import { env } from '@/lib/env'

export function useProposals() {
  return useQuery({
    queryKey: ['proposals'],
    refetchInterval: 5000,
    queryFn: async () => {
      return await getProposals()
    },
  })
}

type ProposalsArgs = {
  governor?: Address
}

export async function getProposals({ governor }: ProposalsArgs = {}) {
  const path = '/proposals'
  const queryParams = new URLSearchParams()
  if (governor) {
    queryParams.set('governor', governor)
  }
  const url =
    new URL(path, env.INDEXER_URL).toString() + '?' + queryParams.toString()

  const response = await fetch(url)

  try {
    const json = await response.json()
    const data = json as EnhancedProposalSummary[]

    return data
  } catch (error) {
    console.error('Failed to fetch proposals', error)
    return []
  }
}
