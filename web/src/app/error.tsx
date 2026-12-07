'use client'

import { Button } from '@/components/ui/button'

// Shown when a page fails to render, usually because the indexer is down.
// Errors aren't cached, so the next request tries again.
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container relative">
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Something went wrong
        </h1>
        <p className="mt-2 text-zinc-500">
          The data for this page couldn&apos;t be loaded. Try again in a few
          seconds.
        </p>
        <Button variant="primary" className="mt-8" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  )
}
