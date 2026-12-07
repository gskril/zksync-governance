/**
 * The first paragraph of a proposal's markdown as plain text, for link
 * previews and search results. Skips headings, so it doesn't repeat the title.
 */
export function summarize(markdown: string, max = 200) {
  const paragraph =
    markdown
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .find((block) => block && !/^(#|\||!\[|```|---)/.test(block)) ?? ''

  const text = paragraph
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links
    .replace(/[*_`~>]+/g, '') // emphasis, code, quotes
    .replace(/^\s*[-+]\s+/gm, '') // list markers
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length <= max) return text
  return `${text.slice(0, text.lastIndexOf(' ', max - 1))}…`
}
