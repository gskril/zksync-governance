import { createConfig } from 'wagmi'
import { baseAccount, injected, safe, walletConnect } from 'wagmi/connectors'

import { env } from './env'
import { chains, transports } from './web3-server'

const appName = 'ZKsync Governance'

// Browser wallets that announce themselves (EIP-6963), like MetaMask and
// Rainbow, are added by wagmi on top of these. `injected()` is the fallback for
// wallets that only set `window.ethereum`.
export const wagmiConfig = createConfig({
  chains,
  connectors: [
    injected(),
    walletConnect({
      projectId: env.WALLETCONNECT_ID,
      metadata: {
        name: appName,
        description:
          'View and vote on proposals in the ZKsync Governance System.',
        url: env.BASE_URL,
        icons: [`${env.BASE_URL}/img/favicon.svg`],
      },
    }),
    baseAccount({ appName }),
    safe(),
  ],
  transports,
})
