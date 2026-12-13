import type { EssayStats } from '../types'

/** Strip the light markdown the writer emits so counts reflect prose. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/^\s*[-+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!clean) return 0
  if (clean.length <= 3) return 1
  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '')
  const groups = trimmed.match(/[aeiouy]{1,2}/g)
  return Math.max(1, groups ? groups.length : 1)
}

export function getStats(markdown: string): EssayStats {
  const text = plainText(markdown)
  const words = text ? text.split(/\s+/).filter(Boolean) : []
  const sentences = text
    ? text.split(/[.!?]+(?:\s|$)/).filter((part) => part.trim().length > 0)
    : []
  const paragraphs = markdown
    .split(/\n{2,}/)
    .filter((block) => block.trim() && !/^#{1,3}\s/.test(block.trim())).length

  const sentenceCount = Math.max(1, sentences.length)
  const wordCount = words.length
  const syllables = words.reduce((sum, word) => sum + countSyllables(word), 0)

  const readability =
    wordCount === 0
      ? 0
      : 206.835 -
        1.015 * (wordCount / sentenceCount) -
        84.6 * (syllables / Math.max(1, wordCount))
  const grade =
    wordCount === 0
      ? 0
      : 0.39 * (wordCount / sentenceCount) +
        11.8 * (syllables / Math.max(1, wordCount)) -
        15.59

  return {
    words: wordCount,
    characters: text.length,
    sentences: sentences.length,
    paragraphs,
    avgSentence: wordCount === 0 ? 0 : wordCount / sentenceCount,
    readingMinutes: wordCount / 220,
    readability: Math.max(0, Math.min(100, readability)),
    grade: Math.max(0, grade),
  }
}

export function readabilityBand(score: number): string {
  if (score === 0) return 'No text yet'
  if (score >= 80) return 'Very easy'
  if (score >= 70) return 'Easy'
  if (score >= 60) return 'Plain'
  if (score >= 50) return 'Fairly hard'
  if (score >= 30) return 'Hard'
  return 'Very hard'
}

export function titleFromMarkdown(markdown: string): string {
  const heading = markdown.match(/^#\s+(.+)$/m)
  if (heading) return heading[1].trim().replace(/[*_`]/g, '')
  const firstLine = plainText(markdown).split(/(?<=[.!?])\s/)[0] ?? ''
  return firstLine.slice(0, 70) || 'Untitled essay'
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
