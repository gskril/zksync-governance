import { type NextRequest, NextResponse } from 'next/server'

/**
 * Returns a real 404 for malformed proposal ids and delegate addresses.
 * Proposal and delegate pages stream behind a loading shell, which starts the
 * response with a 200 before the page can call `notFound()`. (A well-formed
 * id that doesn't exist still gets that 200, with `noindex`, on its first
 * visit, and a cached 404 after.)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const [, page, param] = pathname.split('/')
  if (page === 'proposal' && !/^\d{1,78}$/.test(param)) return notFound(request)
  if (page === 'delegates' && !/^0x[0-9a-fA-F]{40}$/.test(param)) {
    return notFound(request)
  }
}

export const config = {
  matcher: ['/proposal/:id', '/delegates/:address'],
}

/** The not-found page, prerendered by `generateStaticParams` */
function notFound(request: NextRequest) {
  const [, page] = request.nextUrl.pathname.split('/')
  return NextResponse.rewrite(new URL(`/${page}/none`, request.url))
}
