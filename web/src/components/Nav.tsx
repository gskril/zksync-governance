'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense } from 'react'

import { cn } from '@/lib/utils'

import { ConnectButton } from './ConnectButton'

const links = [
  { href: '/', label: 'Proposals' },
  { href: '/delegates', label: 'Delegates' },
  { href: '/create-proposal', label: 'New Proposal', mobile: false },
]

export function Nav() {
  // The path is only known per request in the loading shells of
  // `/proposal/[id]` and `/delegates/[address]`, so it streams in
  return (
    <Suspense fallback={<NavLinks />}>
      <ActiveNavLinks />
    </Suspense>
  )
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />
}

function NavLinks({ pathname }: { pathname?: string }) {
  const isActive = (href: string) => pathname === href

  return (
    <nav className="flex justify-end gap-x-4 sm:gap-x-6 items-center">
      <div className="flex gap-x-4 sm:gap-x-6">
        {links.map(({ href, label, mobile = true }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'text-sm sm:text-base',
              isActive(href) && 'text-brand-primary',
              !mobile && 'hidden sm:block'
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      <ConnectButton />
    </nav>
  )
}
