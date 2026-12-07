import type { Metadata } from 'next'
import Image from 'next/image'
import { Suspense } from 'react'

import { Footer } from '@/components/Footer'
import { IndexerUnavailable } from '@/components/IndexerUnavailable'
import { Nav } from '@/components/Nav'
import { Skeleton } from '@/components/ui/skeleton'
import { getProposals } from '@/lib/indexer'

import { ProposalsClient } from './client'

export const metadata: Metadata = {
  // `/` itself, with `Accept: text/markdown` (`proxy.ts`)
  alternates: { types: { 'text/markdown': '/index.md' } },
}

export default function Home() {
  return (
    <div className="container relative">
      <Nav />

      <div className="mb-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:gap-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <Image
              src="/img/logo-filled.svg"
              alt="ZKsync Logo"
              width={160}
              height={160}
              className="w-28 -rotate-3 rounded-3xl border-6 border-white shadow-[0_0_22px_0_#00000029] md:w-40"
            />

            <div className="space-y-3">
              <h1 className="space-y-2">
                <span className="line block text-2xl font-bold leading-none text-brand-primary">
                  ZKsync
                </span>{' '}
                <span className="block text-3xl font-bold leading-none lg:text-5xl">
                  Governance
                </span>
              </h1>

              <h2 className="text-base text-zinc-500">
                View and vote on proposals in the ZKsync Governance System.
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Streams per request while a proposal is pending or active, since
          those aren't cached */}
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <ProposalList />
      </Suspense>

      <Footer />
    </div>
  )
}

async function ProposalList() {
  const proposals = await getProposals()
  if (!proposals) return <IndexerUnavailable what="proposals" />
  return <ProposalsClient proposals={proposals} />
}
