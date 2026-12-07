import { type NextRequest, NextResponse } from 'next/server'

/**
 * Two jobs, before the CDN cache:
 *
 * - Serves pages as markdown to agents: always at the `.md` URLs, and at the
 *   page URLs when the `Accept` header prefers markdown to HTML (Claude Code
 *   sends `text/markdown, text/html, *\/*`). AI assistants fetching a page for
 *   a person (ChatGPT, Claude) are redirected to the `.md` URL. Browsers keep
 *   getting HTML.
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

  // AI assistants' fetchers send browser-like `Accept` headers. Vercel's CDN
  // keys its cache on the requested URL and `Accept`, not the user agent, so
  // serving them markdown here could cache it for browsers. Instead they're
  // sent to the `.md` URL, and the redirect itself is never cached.
  if (!md && isAssistantFetcher(request.headers.get('user-agent'))) {
    if (markdownPath(page)) {
      const url = new URL(markdownUrl(page) + search, request.url)
      const response = NextResponse.redirect(url, 307)
      response.headers.set('Cache-Control', 'private, no-store')
      return response
    }
  }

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
      has: [
        {
          type: 'header',
          key: 'accept',
          value: '.*[tT][eE][xX][tT]/[mM][aA][rR][kK][dD][oO][wW][nN].*',
        },
      ],
    },
    {
      source: '/delegates',
      has: [
        {
          type: 'header',
          key: 'accept',
          value: '.*[tT][eE][xX][tT]/[mM][aA][rR][kK][dD][oO][wW][nN].*',
        },
      ],
    },
    {
      source: '/',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value: '.*(ChatGPT-User|Claude-User|Perplexity-User).*',
        },
      ],
    },
    {
      source: '/delegates',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value: '.*(ChatGPT-User|Claude-User|Perplexity-User).*',
        },
      ],
    },
    '/index.md',
    '/delegates.md',
    // Always, for the 404 check (and `.md`)
    '/proposal/:id',
    '/delegates/:address',
  ],
}

/** A page's public markdown URL. The home page's is `/index.md`. */
export function markdownUrl(page: string) {
  return page === '/' || page === '' ? '/index.md' : `${page}.md`
}

/** The route that renders a page's markdown */
export function markdownPath(page: string): string | undefined {
  if (page === '/' || page === '' || page === '/index') return '/md'
  if (page === '/delegates') return '/md/delegates'
  if (/^\/(proposal|delegates)\/[^/]+$/.test(page)) return `/md${page}`
}

/**
 * Whether an `Accept` header asks for markdown: it names `text/markdown`
 * (in any case) with a quality at least as high as HTML's, which comes from
 * its most specific range (`text/html`, else `text/*`, else `*\/*`).
 * Wildcards alone never choose markdown. The matcher's `has` condition above
 * checks the first half.
 */
export function prefersMarkdown(accept: string | null) {
  if (!accept) return false
  const ranges = new Map<string, number>()
  for (const part of accept.split(',')) {
    const [range, ...params] = part.split(';').map((s) => s.trim())
    const q = params.find((p) => /^q=/i.test(p))
    const quality = q ? Number(q.slice(2)) : 1
    const key = range.toLowerCase()
    if (!ranges.has(key))
      ranges.set(key, Number.isFinite(quality) ? quality : 0)
  }

  const markdown = ranges.get('text/markdown') ?? 0
  const html =
    ranges.get('text/html') ?? ranges.get('text/*') ?? ranges.get('*/*') ?? 0
  return markdown > 0 && markdown >= html
}

/**
 * Fetchers that AI assistants use when a person asks about a page. Their
 * crawlers for search and training (GPTBot, OAI-SearchBot, ClaudeBot,
 * Claude-SearchBot) keep getting HTML. Keep in sync with the matcher above.
 * https://developers.openai.com/api/docs/bots
 * https://support.claude.com/en/articles/8896518
 */
const ASSISTANT_FETCHERS = /ChatGPT-User|Claude-User|Perplexity-User/

export function isAssistantFetcher(userAgent: string | null) {
  return !!userAgent && ASSISTANT_FETCHERS.test(userAgent)
}
