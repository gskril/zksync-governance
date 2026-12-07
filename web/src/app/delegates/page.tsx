import { Metadata } from 'next'
import Image from 'next/image'
import { Suspense } from 'react'

import { Footer } from '@/components/Footer'
import { IndexerUnavailable } from '@/components/IndexerUnavailable'
import { Nav } from '@/components/Nav'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { DELEGATES_PER_PAGE, getDelegates } from '@/lib/indexer'

import { DelegatesClient } from './client'

const metadata: Metadata = {
  title: 'ZKsync Delegates',
  description: 'View the delegates of the ZKsync Governance System.',
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  // The same page and search, as markdown
  const { page, q } = await searchParams
  const query = new URLSearchParams()
  if (page) query.set('page', page)
  if (q) query.set('q', q)
  const search = query.size ? `?${query}` : ''
  return {
    ...metadata,
    alternates: { types: { 'text/markdown': `/delegates.md${search}` } },
  }
}

type Props = {
  searchParams: Promise<{ page?: string; q?: string }>
}

export default function Delegates({ searchParams }: Props) {
  return (
    <div className="container relative">
      <Nav />

      <div className="mb-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:gap-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <Image
              src="/img/logo-filled-dark.svg"
              alt="ZKsync Logo"
              width={160}
              height={160}
              className="w-28 -rotate-3 rounded-3xl border-6 border-white shadow-[0_0_22px_0_#00000029] md:w-40"
            />

            <div className="space-y-2">
              <h1 className="space-y-2">
                <span className="line block text-2xl font-bold leading-none text-brand-primary">
                  ZKsync
                </span>{' '}
                <span className="block text-3xl font-bold leading-none lg:text-5xl">
                  Delegates
                </span>
              </h1>
              <span className="text-sm text-zinc-500">Quorum: 630M</span>
            </div>
          </div>
        </div>
      </div>

      {/* The search and page are in the URL, so the list renders per request */}
      <Suspense>
        <DelegateList searchParams={searchParams} />
      </Suspense>

      <Footer />
    </div>
  )
}

async function DelegateList({ searchParams }: Props) {
  const { page: _page, q } = await searchParams
  const currentPage = Math.max(1, parseInt(_page ?? '1', 10) || 1)
  const delegates = await getDelegates(currentPage, q)
  if (!delegates) return <IndexerUnavailable what="delegates" />
  const totalPages = q ? 1 : 100

  // Calculate the rank offset based on current page
  const rankOffset = (currentPage - 1) * DELEGATES_PER_PAGE

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = []
    const maxVisible = 5

    if (totalPages <= maxVisible + 2) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Always show first page
      pages.push(1)

      if (currentPage > 3) {
        pages.push('ellipsis')
      }

      // Show pages around current
      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)

      for (let i = start; i <= end; i++) {
        pages.push(i)
      }

      if (currentPage < totalPages - 2) {
        pages.push('ellipsis')
      }

      // Always show last page
      if (totalPages > 1) {
        pages.push(totalPages)
      }
    }

    return pages
  }

  return (
    <>
      <DelegatesClient delegates={delegates} rankOffset={rankOffset} />

      {totalPages > 1 && (
        <Pagination className="mt-6">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href={
                  currentPage > 1 ? `/delegates?page=${currentPage - 1}` : '#'
                }
                aria-disabled={currentPage <= 1}
                className={
                  currentPage <= 1 ? 'pointer-events-none opacity-50' : ''
                }
              />
            </PaginationItem>

            {getPageNumbers().map((page, i) =>
              page === 'ellipsis' ? (
                <PaginationItem key={`ellipsis-${i}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={page}>
                  <PaginationLink
                    href={`/delegates?page=${page}`}
                    isActive={page === currentPage}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                href={
                  currentPage < totalPages
                    ? `/delegates?page=${currentPage + 1}`
                    : '#'
                }
                aria-disabled={currentPage >= totalPages}
                className={
                  currentPage >= totalPages
                    ? 'pointer-events-none opacity-50'
                    : ''
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </>
  )
}
