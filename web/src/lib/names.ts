import { cacheLife } from 'next/cache'
import { delegateNames } from 'shared'
import type { Address } from 'viem'
import { getPublicClient } from 'wagmi/actions'

import { CACHE_LIFE } from './cache'
import { wagmiConfigForServer } from './web3-server'

/** A delegate's known name, or else their ENS name. Server only. */
export async function getName(address: Address) {
  'use cache'
  const known = delegateNames[address.toLowerCase() as Address]
  if (known) {
    cacheLife(CACHE_LIFE.static)
    return known
  }

  try {
    const client = getPublicClient(wagmiConfigForServer, { chainId: 1 })
    const name = await client.getEnsName({ address })
    cacheLife(CACHE_LIFE.name)
    return name ?? undefined
  } catch (error) {
    console.error(`ENS lookup for ${address} failed`, error)
    cacheLife(CACHE_LIFE.retry)
  }
}
