/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import { NextRequest } from 'next/server'

import {
  isAssistantFetcher,
  markdownPath,
  markdownUrl,
  prefersMarkdown,
  proxy,
} from './proxy'

describe('prefersMarkdown', () => {
  test.each<[string | null, boolean]>([
    ['text/markdown, text/html, */*', true], // Claude Code
    ['text/markdown', true],
    ['TEXT/MARKDOWN, text/html', true],
    ['text/html;q=0.5, text/markdown', true],
    ['text/html, text/markdown', true], // a tie goes to markdown
    ['text/markdown;q=0.9, text/html;q=0.8', true],
    ['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', false], // browsers
    ['text/markdown;q=0, text/html', false],
    ['text/markdown;q=0.5, text/html', false],
    ['text/markdown;q=0.9, */*', false],
    ['*/*', false],
    ['text/*', false],
    ['text/*;q=0.9, text/html;q=0.5', false],
    ['', false],
    [null, false],
  ])('%p → %p', (accept, expected) => {
    expect(prefersMarkdown(accept)).toBe(expected)
  })
})

describe('isAssistantFetcher', () => {
  test.each<[string | null, boolean]>([
    [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
      true,
    ],
    ['Claude-User/1.0; +Claude-User@anthropic.com', true],
    ['Mozilla/5.0 (compatible; Perplexity-User/1.0)', true],
    [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.4; +https://openai.com/gptbot',
      false,
    ],
    [
      'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
      false,
    ],
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      false,
    ],
    [null, false],
  ])('%p → %p', (ua, expected) => {
    expect(isAssistantFetcher(ua)).toBe(expected)
  })
})

describe('the matcher', () => {
  test('lets through the assistant fetchers on pages it otherwise skips', async () => {
    const { config } = await import('./proxy')
    const patterns = config.matcher
      .filter((m) => typeof m === 'object' && m.has[0].key === 'user-agent')
      .map((m) => new RegExp(`^${(m as any).has[0].value}$`))
    expect(patterns.length).toBe(2)
    for (const ua of [
      'x ChatGPT-User/1.0 y',
      'Claude-User/1.0',
      'GPTBot/1.4',
    ]) {
      for (const pattern of patterns) {
        expect(pattern.test(ua)).toBe(isAssistantFetcher(ua))
      }
    }
  })

  test('lets through every Accept header that asks for markdown', async () => {
    const { config } = await import('./proxy')
    const has = config.matcher.find((m) => typeof m === 'object')!
    const pattern = new RegExp(`^${has.has[0].value}$`)
    for (const accept of ['text/markdown', 'TEXT/MarkDown;q=0.5']) {
      expect(pattern.test(accept)).toBe(true)
    }
    expect(pattern.test('text/html, */*')).toBe(false)
  })
})

describe('markdownPath', () => {
  test.each<[string, string]>([
    ['/', '/md'],
    ['/index', '/md'],
    ['/proposal/42', '/md/proposal/42'],
    ['/delegates', '/md/delegates'],
    ['/delegates/0xabc', '/md/delegates/0xabc'],
  ])('%p → %p', (page, expected) => {
    expect(markdownPath(page)).toBe(expected)
  })

  test('leaves other pages alone', () => {
    expect(markdownPath('/minters')).toBeUndefined()
    expect(markdownPath('/proposal/42/x')).toBeUndefined()
  })
})

describe('markdownUrl', () => {
  test.each<[string, string]>([
    ['/', '/index.md'],
    ['/proposal/42', '/proposal/42.md'],
    ['/delegates', '/delegates.md'],
  ])('%p → %p', (page, expected) => {
    expect(markdownUrl(page)).toBe(expected)
  })
})

describe('proxy', () => {
  const browserAccept =
    'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  const request = (path: string, userAgent: string) =>
    new NextRequest(`https://example.com${path}`, {
      headers: { accept: browserAccept, 'user-agent': userAgent },
    })

  test('redirects assistant fetchers to the .md URL, uncached', () => {
    const res = proxy(request('/proposal/42?x=1', 'Claude-User/1.0'))!
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe(
      'https://example.com/proposal/42.md?x=1'
    )
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(
      proxy(request('/', 'ChatGPT-User/1.0'))!.headers.get('location')
    ).toBe('https://example.com/index.md')
  })

  test("doesn't redirect browsers, the .md URLs or pages without markdown", () => {
    expect(
      proxy(request('/proposal/42', 'Mozilla/5.0 Chrome/131'))
    ).toBeUndefined()
    const md = proxy(request('/proposal/42.md', 'Claude-User/1.0'))!
    expect(md.headers.get('x-middleware-rewrite')).toContain('/md/proposal/42')
    expect(proxy(request('/minters', 'Claude-User/1.0'))).toBeUndefined()
  })
})
