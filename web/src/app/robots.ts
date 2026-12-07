import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'

export default function robots(): MetadataRoute.Robots {
  return {
    // `/md/` serves the same pages as markdown (`proxy.ts`)
    rules: { userAgent: '*', allow: '/', disallow: '/md/' },
    sitemap: new URL('/sitemap.xml', env.BASE_URL).toString(),
  }
}
