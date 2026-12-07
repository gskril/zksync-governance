import { Nav } from '@/components/Nav'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * The static shell for pages that depend on the URL, shown on the first visit
 * to a URL while the page renders. Later visits get the cached page.
 */
export function PageLoading() {
  return (
    <div className="container">
      <Nav />
      <div className="space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </div>
  )
}
