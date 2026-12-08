'use client'

import { Check, Copy, LogOut, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useConnection, useDisconnect, useEnsName, useSwitchChain } from 'wagmi'
import { zksync } from 'wagmi/chains'

import { ConnectModal } from '@/components/ConnectModal'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useMounted } from '@/hooks/useMounted'
import { env } from '@/lib/env'
import { cn, nameWithFallback } from '@/lib/utils'

export function ConnectButton() {
  const [modalOpen, setModalOpen] = useState(false)
  const isMounted = useMounted()

  const { address, chain } = useConnection()
  const { data: ensName } = useEnsName({ address, chainId: 1 })

  if (address && isMounted) {
    return (
      <div className="flex items-center gap-2">
        {/* `chain` is only set for networks the app is configured for */}
        {!chain && <SwitchNetworkButton />}
        <AccountMenu address={address} ensName={ensName} />
      </div>
    )
  }

  return (
    <>
      <Button
        className="rounded-full px-4"
        variant="primary"
        onClick={() => setModalOpen(true)}
      >
        <Wallet className="hidden sm:block" />
        Connect
      </Button>
      <ConnectModal open={modalOpen} onOpenChange={setModalOpen} />
    </>
  )
}

function SwitchNetworkButton() {
  const switchChain = useSwitchChain()

  return (
    <Button
      className="rounded-full px-4"
      variant="destructive"
      isLoading={switchChain.isPending}
      onClick={() => switchChain.mutate({ chainId: zksync.id })}
      title={`Switch to ${zksync.name}`}
    >
      <span className="hidden sm:inline">Wrong network</span>
      <span className="sm:hidden">Switch network</span>
    </Button>
  )
}

function AccountMenu({
  address,
  ensName,
}: {
  address: `0x${string}`
  ensName: string | null | undefined
}) {
  const disconnect = useDisconnect()
  const [isCopied, setIsCopied] = useState(false)

  function handleCopy(e: Event) {
    // Keep the menu open to show that it worked
    e.preventDefault()
    navigator.clipboard.writeText(address)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({}),
          'border h-fit gap-1.5 rounded-full bg-white pb-1 px-1 sm:pr-4 pt-1 text-foreground hover:bg-white/90'
        )}
      >
        <img
          src={
            ensName
              ? `https://ens-api.gregskril.com/avatar/${ensName}?width=64&fallback=${env.BASE_URL}/img/fallback-avatar.svg`
              : '/img/fallback-avatar.svg'
          }
          alt={nameWithFallback(ensName, address)}
          className="size-8 rounded-full object-cover"
        />
        <span className="hidden sm:block">
          {nameWithFallback(ensName, address)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={handleCopy}>
          {isCopied ? <Check /> : <Copy />}
          {isCopied ? 'Copied' : 'Copy address'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => disconnect.mutate()}>
          <LogOut />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
