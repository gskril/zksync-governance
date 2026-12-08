import { useQuery } from '@tanstack/react-query'
import { type Address, createPublicClient, http } from 'viem'
import { normalize } from 'viem/ens'
import { useConnection } from 'wagmi'
import { mainnet, sepolia } from 'wagmi/chains'

import { env } from './env'
import { transports } from './web3-server'

// Separate from the wagmi config so ENS works no matter which chains the app
// supports, or which chain the wallet is on
const ensClients = {
  [mainnet.id]: createPublicClient({
    chain: mainnet,
    transport: transports[mainnet.id],
  }),
  [sepolia.id]: createPublicClient({ chain: sepolia, transport: http() }),
}

/** Sepolia when the wallet is on Sepolia, otherwise mainnet */
export function getEnsChainId(chainId: number | undefined) {
  return chainId === sepolia.id ? sepolia.id : mainnet.id
}

/**
 * Primary ENS name and avatar for an address, read from Sepolia when the
 * connected wallet is on Sepolia and from mainnet otherwise
 */
export function usePrimaryName(address: Address | undefined) {
  const { chainId } = useConnection()
  const ensChainId = getEnsChainId(chainId)

  const { data } = useQuery({
    queryKey: ['primary-name', ensChainId, address],
    queryFn: async () => {
      const client = ensClients[ensChainId]
      const name = await client.getEnsName({ address: address! })
      if (!name) return { name: undefined, avatar: undefined }

      // ens-api resizes mainnet avatars, but doesn't know about Sepolia
      if (ensChainId === mainnet.id) {
        return {
          name,
          avatar: `https://ens-api.gregskril.com/avatar/${name}?width=64&fallback=${env.BASE_URL}/img/fallback-avatar.svg`,
        }
      }

      let avatar: string | undefined
      try {
        avatar =
          (await client.getEnsAvatar({ name: normalize(name) })) ?? undefined
      } catch {
        // No avatar, or a name that doesn't normalize
      }
      return { name, avatar }
    },
    enabled: !!address,
    retry: false,
    staleTime: 1000 * 60 * 60,
  })

  return { name: data?.name, avatar: data?.avatar }
}
