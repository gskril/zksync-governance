'use server'

import { updateTag } from 'next/cache'
import {
  ZkProtocolUpgradeVetoGovernor,
  ZkToken,
  ZkTokenGovernor,
} from 'shared/contracts'
import { type Hash, isAddressEqual, isHash, parseEventLogs } from 'viem'
import { zksync } from 'viem/chains'
import { getPublicClient } from 'wagmi/actions'

import { tags } from './indexer'
import { GOVERNORS } from './utils'
import { wagmiConfigForServer } from './web3-server'

// Called by the browser after a transaction, once it has seen the indexer
// reach the transaction's block (`wait-for-indexer.ts`). Each action reads the
// receipt from ZKsync and only expires the tags of what the transaction
// changed, so calling one without a real transaction does nothing.

/**
 * After a vote, queue or execute: refreshes the proposal, and the voter's
 * delegate page. `updateTag` makes Next re-render the current page in the
 * action's response.
 */
export async function revalidateProposal(hash: string) {
  const receipt = await getReceipt(hash)
  if (!receipt) return

  const events = parseEventLogs({
    // The governors share these events
    abi: ZkTokenGovernor.abi,
    eventName: ['VoteCast', 'ProposalQueued', 'ProposalExecuted'],
    logs: receipt.logs,
  }).filter((log) =>
    [...GOVERNORS.keys(), ZkProtocolUpgradeVetoGovernor.address].some(
      (governor) => isAddressEqual(governor, log.address)
    )
  )
  for (const event of events) {
    updateTag(tags.proposal(event.args.proposalId.toString()))
    if (event.eventName === 'VoteCast') {
      updateTag(tags.delegate(event.args.voter))
    }
  }

  // Executing an override restores the vetoed ZIP
  const overridden = parseEventLogs({
    abi: ZkProtocolUpgradeVetoGovernor.abi,
    eventName: 'VetoOverridden',
    logs: receipt.logs,
  }).filter((log) =>
    isAddressEqual(log.address, ZkProtocolUpgradeVetoGovernor.address)
  )
  for (const { args } of overridden) {
    updateTag(tags.proposal(args.proposalId.toString()))
  }
}

/** After a delegation: refreshes the delegates whose voting power changed */
export async function revalidateDelegates(hash: string) {
  const receipt = await getReceipt(hash)
  if (!receipt) return

  const events = parseEventLogs({
    abi: ZkToken.abi,
    eventName: 'DelegateChanged',
    logs: receipt.logs,
  }).filter((log) => isAddressEqual(log.address, ZkToken.address))
  for (const { args } of events) {
    updateTag(tags.delegate(args.fromDelegate))
    updateTag(tags.delegate(args.toDelegate))
    updateTag(tags.delegates)
  }
}

/** A successful transaction's receipt, or `undefined` */
async function getReceipt(hash: string) {
  if (!isHash(hash)) return
  try {
    const client = getPublicClient(wagmiConfigForServer, { chainId: zksync.id })
    const receipt = await client.getTransactionReceipt({ hash: hash as Hash })
    if (receipt.status === 'success') return receipt
  } catch (error) {
    console.error(`Couldn't read the receipt for ${hash}`, error)
  }
}
