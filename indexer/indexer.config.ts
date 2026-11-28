import { mkdirSync } from 'node:fs'

import { createIndexer, factory } from 'evm-indexer'
import {
  ZkCappedMinterV2,
  ZkCappedMinterV2Factory,
  ZkGovOpsGovernor,
  ZkProtocolGovernor,
  ZkToken,
  ZkTokenGovernor,
} from 'shared/contracts'

import * as schema from './schema'

const isDev = process.env.NODE_ENV === 'development'

// Stops every contract at this block (used to compare against reference data)
const endBlock = process.env.END_BLOCK ? Number(process.env.END_BLOCK) : undefined
const devEndBlock = endBlock ?? (isDev ? 60410162 : undefined)

// PGlite creates its data directory with a non-recursive mkdir, so a nested
// path like the default has to exist before it opens
function pgliteDirectory() {
  const directory = process.env.PGLITE_DIRECTORY || '.data/pglite'
  mkdirSync(directory, { recursive: true })
  return directory
}

export const indexer = createIndexer({
  chains: {
    zkSync: {
      id: 324,
      // Later URLs are fallbacks
      rpc: [
        process.env.ZKSYNC_RPC_URL,
        process.env.ZKSYNC_RPC_URL_FALLBACK,
        'https://mainnet.era.zksync.io',
      ].filter((url): url is string => !!url),
      ws: process.env.ZKSYNC_WS_URL || undefined,
    },
    // No contracts; only used for ENS lookups in the API
    mainnet: {
      id: 1,
      rpc: process.env.ETH_RPC_URL,
    },
  },
  contracts: {
    Governor: {
      address: [
        ZkTokenGovernor.address,
        ZkProtocolGovernor.address,
        ZkGovOpsGovernor.address,
      ],
      abi: ZkTokenGovernor.abi,
      chain: 'zkSync',
      startBlock: ZkProtocolGovernor.startBlock, // earliest deployment of the 3 governors
      endBlock: devEndBlock,
    },
    Token: {
      address: ZkToken.address,
      abi: ZkToken.abi,
      chain: 'zkSync',
      startBlock: isDev ? 55000000 : ZkToken.startBlock,
      endBlock: devEndBlock,
    },
    CappedMinterFactory: {
      address: ZkCappedMinterV2Factory.address,
      abi: ZkCappedMinterV2Factory.abi,
      chain: 'zkSync',
      startBlock: ZkCappedMinterV2Factory.startBlock,
      endBlock,
    },
    CappedMinter: {
      abi: ZkCappedMinterV2.abi,
      chain: 'zkSync',
      startBlock: ZkCappedMinterV2Factory.startBlock,
      endBlock,
      address: factory({
        address: ZkCappedMinterV2Factory.address,
        event: ZkCappedMinterV2Factory.abi[1],
        parameter: 'minterAddress',
      }),
    },
  },
  schema,
  database: process.env.DATABASE_URL
    ? undefined
    : { kind: 'pglite', directory: pgliteDirectory() },
})
