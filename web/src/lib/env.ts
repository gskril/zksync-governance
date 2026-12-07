// On Vercel: the production domain in production, else the deployment's URL
const vercelUrl =
  process.env.NEXT_PUBLIC_VERCEL_ENV === 'production'
    ? process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
    : process.env.NEXT_PUBLIC_VERCEL_URL

export const env = {
  INDEXER_URL: process.env.NEXT_PUBLIC_INDEXER_URL!,
  ZKSYNC_RPC_URL: process.env.NEXT_PUBLIC_ZKSYNC_RPC_URL!,
  ZKSYNC_RPC_URL_FALLBACK:
    process.env.NEXT_PUBLIC_ZKSYNC_RPC_URL_FALLBACK ?? '',
  ETH_RPC_URL: process.env.NEXT_PUBLIC_ETH_RPC_URL!,
  ETH_RPC_URL_FALLBACK: process.env.NEXT_PUBLIC_ETH_RPC_URL_FALLBACK ?? '',
  WALLETCONNECT_ID: process.env.NEXT_PUBLIC_WALLETCONNECT_ID!,
  BASE_URL:
    process.env.NEXT_PUBLIC_BASE_URL ||
    (vercelUrl
      ? `https://${vercelUrl}`
      : `http://localhost:${process.env.PORT ?? 3000}`),
}

// Get all keys
const keys = Object.keys(env)

// Make sure all keys are defined
for (const key of keys) {
  if (env[key as keyof typeof env] === undefined) {
    throw new Error(`Missing ${key} in environment variables`)
  }
}
