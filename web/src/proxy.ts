import { type NextRequest, NextResponse } from 'next/server'

/**
 * Two jobs, before the CDN cache:
 *
 * - Serves pages as markdown to agents: always at the `.md` URLs, and at the
 *   page URLs when the `Accept` header prefers markdown to HTML (Claude Code
 *   sends `text/markdown, text/html, *\/*`). Browsers keep getting HTML.
 * - Returns a real 404 for malformed proposal ids and delegate addresses.
 *   Those pages stream behind a loading shell, which starts the response with
 *   a 200 before the page can call `notFound()`. (A well-formed id that
 *   doesn't exist still gets that 200, with `noindex`, on its first visit,
 *   and a cached 404 after.)
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const md = pathname.endsWith('.md')
  const page = pathname.replace(/\.md$/, '')

  if (md || prefersMarkdown(request.headers.get('accept'))) {
    const target = markdownPath(page)
    if (target)
      return NextResponse.rewrite(new URL(target + search, request.url))
  }

  const [, section, param] = page.split('/')
  const valid =
    section === 'proposal'
      ? /^\d{1,78}$/.test(param)
      : section !== 'delegates' || !param || /^0x[0-9a-fA-F]{40}$/.test(param)
  if (!valid) {
    // The not-found page, prerendered by `generateStaticParams`
    return NextResponse.rewrite(new URL(`/${section}/none`, request.url))
  }
}

export const config = {
  matcher: [
    // Pages with a markdown version only need this when an agent asks for it.
    // (The config must be literal, so this repeats.)
    {
      source: '/',
      has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
    },
    {
      source: '/delegates',
      has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
    },
    '/delegates.md',
    // Always, for the 404 check (and `.md`)
    '/proposal/:id',
    '/delegates/:address',
  ],
}

/** The route that renders a page's markdown */
export function markdownPath(page: string): string | undefined {
  if (page === '/' || page === '') return '/md'
  if (page === '/delegates') return '/md/delegates'
  if (/^\/(proposal|delegates)\/[^/]+$/.test(page)) return `/md${page}`
}

/**
 * Whether an `Accept` header prefers `text/markdown` to `text/html`. Each
 * type's quality comes from its most specific matching range (`text/markdown`
 * over `text/*` over `*\/*`). On a tie, markdown wins only if it's named
 * explicitly before HTML, so `*\/*` alone gets HTML.
 */
export function prefersMarkdown(accept: string | null) {
  if (!accept) return false
  const ranges = accept.split(',').map((part, index) => {
    const [range, ...params] = part.split(';').map((s) => s.trim())
    const q = params.find((p) => /^q=/i.test(p))
    const quality = q ? Number(q.slice(2)) : 1
    return {
      range: range.toLowerCase(),
      q: Number.isFinite(quality) ? quality : 0,
      index,
    }
  })

  const match = (type: string) => {
    const [main] = type.split('/')
    const candidates = [type, `${main}/*`, '*/*']
    for (const [specificity, range] of candidates.entries()) {
      const found = ranges.find((r) => r.range === range)
      if (found) return { ...found, exact: specificity === 0 }
    }
    return { q: 0, index: Infinity, exact: false }
  }

  const markdown = match('text/markdown')
  const html = match('text/html')
  if (markdown.q !== html.q) return markdown.q > html.q
  return (
    markdown.q > 0 &&
    markdown.exact &&
    (!html.exact || markdown.index < html.index)
  )
}
