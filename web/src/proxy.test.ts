/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'

import { markdownPath, prefersMarkdown } from './proxy'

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

describe('the matcher', () => {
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
