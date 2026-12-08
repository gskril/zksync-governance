'use client'

import { Loader2, QrCode, Wallet } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { type Connector, useConnect, useConnectors } from 'wagmi'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConnectModal({ open, onOpenChange }: Props) {
  const connectors = useVisibleConnectors()
  const connect = useConnect({
    mutation: { onSuccess: () => onOpenChange(false) },
  })

  // Start each time the modal opens without the last attempt's error
  const { reset } = connect
  useEffect(() => {
    if (open) reset()
  }, [open, reset])

  function handleConnect(connector: Connector) {
    // WalletConnect shows its own QR code modal, which this dialog would sit on
    if (connector.type === 'walletConnect') onOpenChange(false)
    connect.mutate({ connector })
  }

  const pending = connect.isPending ? connect.variables?.connector : undefined
  const pendingUid = pending && 'uid' in pending ? pending.uid : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm rounded-lg p-5">
        <DialogHeader className="text-left">
          <DialogTitle>Connect a wallet</DialogTitle>
          <DialogDescription>
            Choose how you want to connect to ZKsync Governance.
          </DialogDescription>
        </DialogHeader>

        <ul className="flex flex-col gap-1.5">
          {connectors.map((connector) => {
            const isPending = pendingUid === connector.uid

            return (
              <li key={connector.uid}>
                <button
                  type="button"
                  disabled={connect.isPending}
                  onClick={() => handleConnect(connector)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md border bg-white px-3 py-2.5 text-left font-medium transition-colors',
                    'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
                    'disabled:cursor-not-allowed disabled:opacity-60',
                    isPending && 'border-brand-primary disabled:opacity-100'
                  )}
                >
                  <ConnectorIcon connector={connector} />
                  <span className="flex-1">{connectorName(connector)}</span>
                  {isPending && (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>

        {connect.isPending && (
          <p className="text-sm text-muted-foreground">
            Confirm the connection in your wallet.
          </p>
        )}

        {connect.error && (
          <p role="alert" className="text-sm text-brand-red">
            {errorMessage(connect.error)}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}

function useVisibleConnectors() {
  const connectors = useConnectors()

  return useMemo(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window
    const hasAnnouncedWallet = connectors.some(
      (c) => c.type === 'injected' && c.id !== 'injected'
    )
    const hasWindowEthereum =
      typeof window !== 'undefined' && 'ethereum' in window

    const visible = connectors.filter((connector) => {
      // Only usable inside the Safe{Wallet} app
      if (connector.type === 'safe') return inIframe
      // The generic `window.ethereum` connector, for wallets that don't
      // announce themselves. Otherwise it duplicates an announced one.
      if (connector.id === 'injected') {
        return hasWindowEthereum && !hasAnnouncedWallet
      }
      return true
    })

    // Wallets in this browser first
    const isInjected = (c: Connector) => (c.type === 'injected' ? 0 : 1)
    return visible.sort((a, b) => isInjected(a) - isInjected(b))
  }, [connectors])
}

function connectorName(connector: Connector) {
  if (connector.id === 'injected') return 'Browser Wallet'
  return connector.name
}

function ConnectorIcon({ connector }: { connector: Connector }) {
  if (connector.icon) {
    return (
      <img
        src={connector.icon}
        alt=""
        className="size-8 shrink-0 rounded-md object-contain"
      />
    )
  }

  const Icon = connector.type === 'walletConnect' ? QrCode : Wallet
  const color =
    connector.type === 'walletConnect'
      ? 'bg-[#3b99fc]'
      : connector.type === 'baseAccount'
        ? 'bg-[#0000ff]'
        : 'bg-brand-primary'

  return (
    <span
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-md text-white',
        color
      )}
    >
      <Icon className="size-4" />
    </span>
  )
}

function errorMessage(error: Error) {
  if ('shortMessage' in error && typeof error.shortMessage === 'string') {
    return error.shortMessage
  }
  return error.message
}
