import type { ReactNode } from 'react'

const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/|mailto:)[^)\s]+\))/g

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  INLINE.lastIndex = 0

  while ((match = INLINE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const token = match[0]
    const key = `${match.index}-${token.slice(0, 8)}`

    if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>)
    } else if (token.startsWith('[')) {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (link) {
        nodes.push(
          <a key={key} href={link[2]} target="_blank" rel="noopener noreferrer">
            {link[1]}
          </a>,
        )
      } else {
        nodes.push(token)
      }
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>)
    }
    last = match.index + token.length
  }

  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

type Block =
  | { type: 'h1' | 'h2' | 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'hr' }

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let paragraph: string[] = []

  const flushParagraph = () => {
    const text = paragraph.join(' ').trim()
    if (text) blocks.push({ type: 'p', text })
    paragraph = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    const trimmed = line.trim()

    if (!trimmed) {
      flushParagraph()
      continue
    }

    if (/^#{1,3}\s+/.test(trimmed)) {
      flushParagraph()
      const level = trimmed.match(/^#+/)?.[0].length ?? 1
      const text = trimmed.replace(/^#{1,3}\s+/, '')
      blocks.push({
        type: level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3',
        text,
      })
      continue
    }

    if (/^([-*_])\1{2,}$/.test(trimmed.replace(/\s/g, ''))) {
      flushParagraph()
      blocks.push({ type: 'hr' })
      continue
    }

    if (trimmed.startsWith('> ')) {
      flushParagraph()
      const previous = blocks[blocks.length - 1]
      if (previous?.type === 'quote') previous.lines.push(trimmed.slice(2))
      else blocks.push({ type: 'quote', lines: [trimmed.slice(2)] })
      continue
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      flushParagraph()
      const text = trimmed.replace(/^[-*+]\s+/, '')
      const previous = blocks[blocks.length - 1]
      if (previous?.type === 'ul') previous.items.push(text)
      else blocks.push({ type: 'ul', items: [text] })
      continue
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      flushParagraph()
      const text = trimmed.replace(/^\d+[.)]\s+/, '')
      const previous = blocks[blocks.length - 1]
      if (previous?.type === 'ol') previous.items.push(text)
      else blocks.push({ type: 'ol', items: [text] })
      continue
    }

    paragraph.push(trimmed)
  }

  flushParagraph()
  return blocks
}

export function Markdown({
  content,
  className = 'prose',
}: {
  content: string
  className?: string
}) {
  const blocks = parseBlocks(content)

  return (
    <div className={className}>
      {blocks.map((block, index) => {
        if (block.type === 'h1') return <h1 key={index}>{renderInline(block.text)}</h1>
        if (block.type === 'h2') return <h2 key={index}>{renderInline(block.text)}</h2>
        if (block.type === 'h3') return <h3 key={index}>{renderInline(block.text)}</h3>
        if (block.type === 'hr') return <hr key={index} />
        if (block.type === 'quote') {
          return (
            <blockquote key={index}>
              {block.lines.map((line, lineIndex) => (
                <p key={lineIndex}>{renderInline(line)}</p>
              ))}
            </blockquote>
          )
        }
        if (block.type === 'ul' || block.type === 'ol') {
          const List = block.type === 'ul' ? 'ul' : 'ol'
          return (
            <List key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </List>
          )
        }
        return <p key={index}>{renderInline(block.text)}</p>
      })}
    </div>
  )
}
