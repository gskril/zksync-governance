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
  // Cut at the last space that leaves room for the ellipsis, else mid-word
  const space = text.lastIndexOf(' ', max - 1)
  return `${text.slice(0, space > 0 ? space : max - 1)}…`
}
