/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'

import { summarize } from './summary'

describe('summarize', () => {
  test('takes the first paragraph after the title, as plain text', () => {
    const md =
      '# [ZIP-1] Upgrade\n\n## Summary\n\nThis **upgrades** the [bridge](https://x.example) and `L1`.\n\nMore.'
    expect(summarize(md)).toBe('This upgrades the bridge and L1.')
  })

  test('skips tables and images', () => {
    expect(summarize('| a | b |\n| - | - |\n\n![x](y.png)\n\nText')).toBe(
      'Text'
    )
  })

  test('cuts a long word at the limit', () => {
    const cut = summarize('x'.repeat(300))
    expect(cut).toBe(`${'x'.repeat(199)}…`)
    expect(cut.length).toBe(200)
  })

  test('cuts long text at a word', () => {
    expect(summarize('one two three four', 12)).toBe('one two…')
  })
})
