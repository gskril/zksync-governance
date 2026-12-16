'use client'

import { EnhancedProposal } from 'indexer/types'
import { CircleAlert } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import {
  ZkTokenGovernor as GovernorContract,
  ZkProtocolUpgradeCouncilToken,
  ZkToken,
} from 'shared/contracts'
import {
  useChainId,
  useConnection,
  useReadContract,
  useReadContracts,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { zksync } from 'wagmi/chains'

import { useOwnVote } from '@/components/ProposalVotes'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { revalidateProposal } from '@/lib/actions'
import { activeGovernor, seats, votingPeriod } from '@/lib/optimistic'
import { ownVoteFromReceipt } from '@/lib/own-vote'
import { bigintToFormattedString, formatTimestamp } from '@/lib/utils'
import { refreshAfter } from '@/lib/wait-for-indexer'

import { Alert, AlertDescription, AlertTitle } from './ui/alert'

export function VoteButton({ proposal }: { proposal: EnhancedProposal }) {
  const { address } = useConnection()
  const tx = useWriteContract()
  const receipt = useWaitForTransactionReceipt({
    hash: tx.data,
    chainId: zksync.id,
  })
  const currentChainId = useChainId()
  const { mutate: switchChain } = useSwitchChain()
  const ownVote = useOwnVote()
  const router = useRouter()

  // A ZIP's council members vote with council seats, and delegates can only
  // veto it (vote against), on the Veto Governor. All governors share the
  // voting functions.
  const { stage } = proposal
  const governor = activeGovernor(proposal)
  const snapshot = BigInt(votingPeriod(proposal).start)
  const amount = (votes: bigint | string) =>
    stage === 'council'
      ? seats(votes.toString())
      : `${bigintToFormattedString(votes)} $ZK`

  const multicall = useReadContracts({
    contracts: [
      {
        address: governor,
        abi: GovernorContract.abi,
        functionName: 'hasVoted',
        // @ts-expect-error: the query is not run until the address and blockNumber are known
        args: [BigInt(proposal.id), address],
      },
      {
        abi: ZkToken.abi,
        address:
          stage === 'council'
            ? ZkProtocolUpgradeCouncilToken.address
            : ZkToken.address,
        functionName: 'getPastVotes',
        args: address ? [address, snapshot] : undefined,
      },
    ],
    query: {
      enabled: !!address && !!proposal?.id,
    },
  })

  const hasVoted = multicall.data?.[0].result
  const votingPower = multicall.data?.[1].result

  useEffect(() => {
    if (receipt.data?.status !== 'success') return
    multicall.refetch()

    // Count the vote on the page now, as the governor recorded it
    const vote = ownVoteFromReceipt(receipt.data.logs, proposal, governor)
    if (vote) ownVote.show(vote)

    // Then load the page again. If the indexer didn't catch up in time, the
    // reloaded data can't have the vote, so it stays counted.
    refreshAfter(
      receipt.data,
      revalidateProposal,
      router.refresh,
      ownVote.indexed
    )
  }, [receipt.data])

  // Early return if proposal.id is not available
  if (!proposal?.id) {
    return <Button variant="primary" disabled isLoading />
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.target as HTMLFormElement)
    // A veto is a vote against
    const choice = stage === 'veto' ? 0 : Number(formData.get('choice'))
    const reason = formData.get('reason') as string

    if (reason) {
      tx.mutate({
        address: governor,
        abi: GovernorContract.abi,
        functionName: 'castVoteWithReason',
        args: [BigInt(proposal.id), choice, reason],
        chainId: zksync.id,
      })
    } else {
      tx.mutate({
        address: governor,
        abi: GovernorContract.abi,
        functionName: 'castVote',
        args: [BigInt(proposal.id), choice],
        chainId: zksync.id,
      })
    }
  }

  if (address && !multicall.data) {
    return <Button variant="primary" disabled isLoading />
  }

  if (!address) {
    return (
      <Button variant="primary" className="font-bold" disabled>
        {stage === 'veto' ? 'Connect to Veto' : 'Connect to Vote'}
      </Button>
    )
  }

  const action = stage === 'veto' ? 'Veto' : 'Vote'
  const submitLabel = `${action} with ${amount(votingPower ?? BigInt(0))}`

  return (
    <Dialog>
      <DialogTrigger asChild={currentChainId === zksync.id}>
        <Button
          variant="primary"
          className="font-bold"
          disabled={hasVoted === true}
          onClick={(e) => {
            if (currentChainId !== zksync.id) {
              e.preventDefault()
              switchChain({ chainId: zksync.id })
            }
          }}
        >
          {hasVoted === true
            ? stage === 'veto'
              ? 'Already Vetoed'
              : 'Already Voted'
            : currentChainId !== zksync.id
              ? 'Switch chains'
              : submitLabel}
        </Button>
      </DialogTrigger>

      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold">
              {stage === 'veto' ? 'Veto Onchain' : 'Vote Onchain'}
            </DialogTitle>

            <DialogDescription className="text-base">
              {stage === 'veto' && (
                <>
                  This protocol upgrade passes unless{' '}
                  {bigintToFormattedString(proposal.vetoThreshold ?? '0')} ZK
                  vetoes it by{' '}
                  {formatTimestamp(proposal.vetoEndTimestamp!, {
                    includeTime: true,
                  })}
                  .{' '}
                </>
              )}
              Once submitted, your vote cannot be changed.
            </DialogDescription>
          </DialogHeader>

          {/* Select choice. A veto has only one. */}
          <div className="space-y-4">
            {stage !== 'veto' && (
              <RadioGroup defaultValue="1" name="choice" disabled={!!tx.data}>
                <VoteRadioGroupItem id="1" label="For" />
                <VoteRadioGroupItem id="0" label="Against" />
                <VoteRadioGroupItem id="2" label="Abstain" />
              </RadioGroup>
            )}

            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="reason">Reason</Label>
                <span className="text-sm text-muted-foreground">Optional</span>
              </div>
              <Textarea
                id="reason"
                name="reason"
                placeholder="I believe..."
                disabled={!!tx.data}
              />
            </div>
          </div>

          {votingPower === BigInt(0) && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Unable to vote</AlertTitle>
              <AlertDescription>
                {stage === 'council'
                  ? 'Only council members can vote on this proposal before its veto period.'
                  : 'You currently have 0 voting power.'}
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="flex-col! items-end gap-1.5">
            <div className="flex items-center gap-2">
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>

              {receipt.isSuccess ? (
                <DialogClose asChild>
                  <Button className="bg-green-600 font-bold hover:bg-green-600/90">
                    Success!
                  </Button>
                </DialogClose>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  className="font-bold"
                  isLoading={tx.isPending || receipt.isLoading}
                  disabled={votingPower === BigInt(0)}
                >
                  {submitLabel}
                </Button>
              )}
            </div>

            {tx.data && (
              <a
                href={`https://explorer.zksync.io/tx/${tx.data}`}
                target="_blank"
                className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
              >
                View on Block Explorer
              </a>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function VoteRadioGroupItem({ id, label }: { id: string; label: string }) {
  return (
    <Label
      htmlFor={id}
      className="flex items-center space-x-2 bg-gray-100 border rounded-md p-2"
    >
      <span className="w-full">{label}</span>
      <RadioGroupItem value={id} id={id} className="" />
    </Label>
  )
}
