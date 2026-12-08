import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // wagmi's Base Account connector only loads the SDK in the browser. Its
  // Node entry pulls in the CDP SDK, whose optional x402 imports can't be
  // bundled, so leave it to Node on the server.
  serverExternalPackages: ['@base-org/account'],
  // Advertise each page's markdown in a `Link` header too, for clients that
  // read headers but don't parse the HTML (`<link rel="alternate">` is in the
  // page metadata). Not on responses already negotiated to markdown.
  async headers() {
    const page = (source: string, markdown: string) => ({
      source,
      missing: [
        {
          type: 'header' as const,
          key: 'accept',
          value: '.*[mM][aA][rR][kK][dD][oO][wW][nN].*',
        },
      ],
      headers: [
        {
          key: 'Link',
          value: `<${markdown}>; rel="alternate"; type="text/markdown"`,
        },
      ],
    })
    return [
      page('/', '/md'),
      page('/proposal/:id(\\d+)', '/proposal/:id.md'),
      page('/delegates', '/delegates.md'),
      page('/delegates/:address(0x[0-9a-fA-F]{40})', '/delegates/:address.md'),
    ]
  },
}

export default nextConfig
