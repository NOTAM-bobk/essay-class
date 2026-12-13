import { getStats } from '../lib/text'
import { EXAMPLE_TOPICS } from '../lib/options'
import { Markdown } from './Markdown'
import {
  IconAlert,
  IconCopy,
  IconDownload,
  IconFeather,
  IconPrint,
  IconUndo,
} from './Icons'

interface Props {
  draft: string
  busy: boolean
  error: string
  canUndo: boolean
  onUndo: () => void
  onCopy: () => void
  onDownload: () => void
  onPrint: () => void
  onPickExample: (topic: string) => void
  onDismissError: () => void
}

export function DraftPanel({
  draft,
  busy,
  error,
  canUndo,
  onUndo,
  onCopy,
  onDownload,
  onPrint,
  onPickExample,
  onDismissError,
}: Props) {
  const stats = getStats(draft)
  const hasText = draft.trim().length > 0

  return (
    <section className="panel draft-panel" aria-labelledby="draft-title">
      <div className="draft-head">
        <div className="draft-title-wrap">
          <span className="eyebrow">Draft</span>
          <h2 id="draft-title" className="draft-title">
            {hasText ? 'Your essay' : 'The page'}
          </h2>
          {hasText && (
            <span className="draft-meta">
              {stats.words} words · {Math.max(1, Math.ceil(stats.readingMinutes))} min read
            </span>
          )}
        </div>
        <div className="draft-actions" aria-label="Draft actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last change"
            title="Undo last change"
          >
            <IconUndo size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onCopy}
            disabled={!hasText}
            aria-label="Copy essay"
            title="Copy essay"
          >
            <IconCopy size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onDownload}
            disabled={!hasText}
            aria-label="Download as markdown"
            title="Download as markdown"
          >
            <IconDownload size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onPrint}
            disabled={!hasText}
            aria-label="Print or save as PDF"
            title="Print or save as PDF"
          >
            <IconPrint size={17} />
          </button>
        </div>
      </div>

      <div className="draft-body">
        {error && (
          <div className="notice bad" role="alert">
            <IconAlert size={16} />
            <span>{error}</span>
            <button
              type="button"
              className="notice-close"
              onClick={onDismissError}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {!hasText && !busy && (
          <div className="empty">
            <span className="empty-icon">
              <IconFeather size={24} />
            </span>
            <h3>Nothing written yet</h3>
            <p>
              Describe your topic above. Choose a type, length and tone, then press
              Write essay.
            </p>
            <div className="examples">
              <span className="examples-label">Try one</span>
              {EXAMPLE_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className="example"
                  onClick={() => onPickExample(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}

        {!hasText && busy && (
          <div className="skeleton" aria-live="polite" aria-label="Writing your essay">
            <span className="skeleton-line" style={{ width: '58%' }} />
            <span className="skeleton-line" style={{ width: '96%' }} />
            <span className="skeleton-line" style={{ width: '88%' }} />
            <span className="skeleton-line" style={{ width: '92%' }} />
            <span className="skeleton-line" style={{ width: '40%' }} />
            <span className="skeleton-line" style={{ width: '94%' }} />
          </div>
        )}

        {hasText && (
          <article className="page" aria-live="polite">
            <Markdown content={busy ? `${draft} ▍` : draft} className="prose essay-prose" />
            {busy && <p className="writing-line">Writing…</p>}
          </article>
        )}
      </div>
    </section>
  )
}
