import { createIndexer } from 'evm-indexer-t3'
import {
  ZkCappedMinterV2,
  ZkCappedMinterV2Factory,
  ZkGovOpsGovernor,
  ZkProtocolGovernor,
  ZkToken,
  ZkTokenGovernor,
} from 'shared/contracts'

import { schema } from './schema'

const env = process.env
const rpc = [
  env.ZKSYNC_RPC_URL,
  env.ZKSYNC_RPC_URL_FALLBACK,
  'https://mainnet.era.zksync.io',
].filter((url): url is string => !!url)

// Index from N blocks before the head instead of each contract's deploy block (local testing).
// Rows created before that point (proposals, accounts) won't exist.
const back = env.START_BACK ? -Number(env.START_BACK) : undefined

export const indexer = createIndexer({
  chains: {
    zkSync: {
      id: 324,
      rpc,
      ws: env.ZKSYNC_WS_URL,
      // zkSync Era has a single sequencer and doesn't reorg in practice. Its `finalized` tag
      // (L1-executed batches) lags ~23h, which would keep ~13k blocks in the undo window.
      finality: { confirmations: Number(env.CONFIRMATIONS ?? 64) },
      // Fewer parallel log fetches keeps memory low through the ZK airdrop (millions of delegation logs).
      concurrency: 2,
    },
  },
  // Postgres in production, a SQLite file otherwise.
  database: env.DATABASE_URL ?? env.DATABASE_PATH ?? 'indexer.db',
  // Its own Postgres schema, so it can share a database with the old Ponder tables.
  databaseSchema: env.INDEXER_DB_SCHEMA ?? 'indexer',
  // Bump when helpers imported by handlers (utils.ts, ABIs) change in a way that affects indexed data.
  version: '1',
  // Rows kept in memory between handlers (accounts are re-read often).
  maxCacheRows: 50_000,
  schema,
  contracts: {
    Governor: {
      chain: 'zkSync',
      abi: ZkTokenGovernor.abi,
      address: [
        ZkTokenGovernor.address,
        ZkProtocolGovernor.address,
        ZkGovOpsGovernor.address,
      ],
      startBlock: back ?? ZkProtocolGovernor.startBlock, // earliest deployment of the 3 governors
    },
    Token: {
      chain: 'zkSync',
      abi: ZkToken.abi,
      address: ZkToken.address,
      startBlock: back ?? ZkToken.startBlock,
    },
    CappedMinterFactory: {
      chain: 'zkSync',
      abi: ZkCappedMinterV2Factory.abi,
      address: ZkCappedMinterV2Factory.address,
      startBlock: back ?? ZkCappedMinterV2Factory.startBlock,
    },
    CappedMinter: {
      chain: 'zkSync',
      abi: ZkCappedMinterV2.abi,
      startBlock: back ?? ZkCappedMinterV2Factory.startBlock,
      factory: {
        address: ZkCappedMinterV2Factory.address,
        event: ZkCappedMinterV2Factory.abi[1],
        parameter: 'minterAddress',
      },
    },
  },
})
