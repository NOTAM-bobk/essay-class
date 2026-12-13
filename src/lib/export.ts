import { plainText, titleFromMarkdown } from './text'

function download(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'essay'
  )
}

export function downloadMarkdown(markdown: string): void {
  download(`${slugify(titleFromMarkdown(markdown))}.md`, markdown, 'text/markdown;charset=utf-8')
}

export function downloadText(markdown: string): void {
  download(`${slugify(titleFromMarkdown(markdown))}.txt`, plainText(markdown), 'text/plain;charset=utf-8')
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

/** Open a clean print view of the essay, then hand it to the browser. */
export function printEssay(markdown: string): void {
  const title = titleFromMarkdown(markdown)
  const paragraphs = markdown
    .replace(/^#\s+.*$/m, '')
    .split(/\n{2,}/)
    .map((block) => plainText(block))
    .filter(Boolean)
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.position = 'fixed'
  frame.style.right = '0'
  frame.style.bottom = '0'
  frame.style.width = '0'
  frame.style.height = '0'
  frame.style.border = '0'
  document.body.appendChild(frame)

  const doc = frame.contentDocument
  if (!doc) {
    frame.remove()
    return
  }
  doc.open()
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { margin: 25mm 22mm; }
  body { font-family: Georgia, 'Times New Roman', serif; font-size: 12pt; line-height: 1.65; color: #111; }
  h1 { font-size: 20pt; line-height: 1.25; margin: 0 0 18pt; }
  h2 { font-size: 14pt; margin: 16pt 0 6pt; }
  p { margin: 0 0 10pt; }
</style></head><body>
<h1>${escapeHtml(title)}</h1>
${paragraphs
  .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
  .join('\n')}
</body></html>`)
  doc.close()
  frame.contentWindow?.focus()
  frame.contentWindow?.print()
  setTimeout(() => frame.remove(), 60_000)
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
