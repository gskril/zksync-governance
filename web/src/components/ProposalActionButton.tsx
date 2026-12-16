'use client'

import { EnhancedProposal } from 'indexer/types'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ZkTokenGovernor as GovernorContract } from 'shared/contracts'
import {
  useConnection,
  useSimulateContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { zksync } from 'wagmi/chains'

import { revalidateProposal } from '@/lib/actions'
import { activeGovernor } from '@/lib/optimistic'
import { cn } from '@/lib/utils'
import { refreshAfter } from '@/lib/wait-for-indexer'

import { Button, buttonVariants } from './ui/button'

interface Props {
  proposal: EnhancedProposal
  action: 'execute' | 'queue'
}

export function ProposalActionButton({ proposal, action }: Props) {
  const { address, chainId } = useConnection()
  const tx = useWriteContract()
  const router = useRouter()
  const receipt = useWaitForTransactionReceipt({
    hash: tx.data,
    chainId: zksync.id,
  })
  const switchChain = useSwitchChain()

  // A ZIP is queued on the Council Governor once the council passes it, which
  // starts the veto period, then on the Veto Governor once that passes. It's
  // executed on the Council Governor.
  const data = {
    address: action === 'queue' ? activeGovernor(proposal) : proposal.governor,
    abi: GovernorContract.abi,
    functionName: action,
    args: [
      proposal.targets, // targets
      proposal.values.map((value) => BigInt(value || '0')), // values
      proposal.calldatas, // calldatas
      proposal.descriptionHash, // descriptionHash
    ],
    // The governors live on ZKsync. Without this, a wallet on another network
    // would send the transaction to the same address on that network.
    chainId: zksync.id,
  } as const

  const simulate = useSimulateContract({
    ...data,
    query: { enabled: !!address },
  })

  // Show the proposal's new status
  useEffect(() => {
    if (receipt.data?.status !== 'success') return
    refreshAfter(receipt.data, revalidateProposal, router.refresh)
  }, [receipt.data])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (tx.isPending || switchChain.isPending) return
    if (chainId !== zksync.id) {
      try {
        await switchChain.mutateAsync({ chainId: zksync.id })
      } catch {
        // Rejected, or the wallet can't switch (e.g. a Safe on another network).
        // The error is shown below the button.
        return
      }
    }
    tx.mutate(data)
  }

  if (!simulate.data) return null

  if (receipt.isSuccess) {
    return (
      <a
        className={cn(
          buttonVariants(),
          'bg-green-600 font-bold hover:bg-green-600/90'
        )}
        href={`https://explorer.zksync.io/tx/${tx.data}`}
        target="_blank"
      >
        Success!
      </a>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <Button
        type="submit"
        variant="primary"
        className="w-full font-bold capitalize"
        isLoading={tx.isPending || receipt.isLoading || switchChain.isPending}
      >
        {action}
      </Button>
      {switchChain.error && (
        <p className="mt-2 text-sm text-red-600">
          Switch your wallet to ZKsync to {action} this proposal.
        </p>
      )}
    </form>
  )
}
