import { useState } from 'react'
import type { Brief, Review, SavedDraft, ToolTab } from '../types'
import { REFINE_ACTIONS } from '../lib/prompts'
import { formatDate, getStats, readabilityBand } from '../lib/text'
import { Markdown } from './Markdown'
import {
  IconAlert,
  IconBars,
  IconClock,
  IconGauge,
  IconList,
  IconRefresh,
  IconSparkle,
  IconTrash,
  IconWand,
} from './Icons'

type Busy = 'draft' | 'outline' | 'refine' | 'review' | null

interface Props {
  tab: ToolTab
  onTab: (tab: ToolTab) => void
  brief: Brief
  draft: string
  outline: string
  review: Review | null
  drafts: SavedDraft[]
  busy: Busy
  error: string
  hasKey: boolean
  onOutline: () => void
  onDraftFromOutline: () => void
  onRefine: (instruction: string, label: string) => void
  onReview: () => void
  onRestore: (draft: SavedDraft) => void
  onDelete: (id: string) => void
  onOpenKey: () => void
}

const TABS: { id: ToolTab; label: string; icon: typeof IconList }[] = [
  { id: 'outline', label: 'Outline', icon: IconList },
  { id: 'refine', label: 'Refine', icon: IconWand },
  { id: 'review', label: 'Review', icon: IconGauge },
  { id: 'stats', label: 'Stats', icon: IconBars },
  { id: 'history', label: 'History', icon: IconClock },
]

export function ToolsPanel(props: Props) {
  const { tab, onTab, busy } = props
  const [custom, setCustom] = useState('')

  return (
    <section className="panel rail-panel" aria-labelledby="tools-title">
      <div className="rail-head">
        <div className="rail-head-top">
          <span className="eyebrow">Advanced tools</span>
          <span className={`rail-state ${busy ? 'live' : ''}`}>
            {busy ? 'Working' : 'Ready'}
          </span>
        </div>
        <h2 id="tools-title" className="sr-only">
          Advanced tools
        </h2>
        <div className="tabs" role="tablist" aria-label="Advanced tools">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`tool-panel-${item.id}`}
                className={`tab ${active ? 'active' : ''}`}
                onClick={() => onTab(item.id)}
              >
                <Icon size={15} />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="rail-body"
        role="tabpanel"
        id={`tool-panel-${tab}`}
        aria-live="polite"
      >
        {props.error && (
          <div className="notice bad" role="alert">
            <IconAlert size={16} />
            <span>{props.error}</span>
          </div>
        )}

        {tab === 'outline' && <OutlineView {...props} />}
        {tab === 'refine' && (
          <RefineView
            {...props}
            custom={custom}
            onCustom={setCustom}
          />
        )}
        {tab === 'review' && <ReviewView {...props} />}
        {tab === 'stats' && <StatsView draft={props.draft} busy={busy} />}
        {tab === 'history' && <HistoryView {...props} />}
      </div>
    </section>
  )
}

function EmptyTool({
  title,
  body,
}: {
  title: string
  body: string
}) {
  return (
    <div className="tool-empty">
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  )
}

function OutlineView({
  outline,
  busy,
  brief,
  hasKey,
  onOutline,
  onDraftFromOutline,
  onOpenKey,
}: Props) {
  const outlineBusy = busy === 'outline'
  const ready = brief.topic.trim().length > 0

  return (
    <div className="tool-stack">
      <p className="tool-lead">
        Plan first. Build a section-by-section skeleton, then write from it.
      </p>

      {!outline && !outlineBusy && (
        <EmptyTool
          title={ready ? 'No outline yet' : 'Start with a topic'}
          body={
            ready
              ? 'The outline uses your topic, type and audience. You can change any part of the brief first.'
              : 'Add a topic in the composer and the outline will follow it.'
          }
        />
      )}

      {outlineBusy && (
        <div className="skeleton small" aria-label="Building outline">
          <span className="skeleton-line" style={{ width: '52%' }} />
          <span className="skeleton-line" style={{ width: '84%' }} />
          <span className="skeleton-line" style={{ width: '72%' }} />
          <span className="skeleton-line" style={{ width: '88%' }} />
          <span className="skeleton-line" style={{ width: '46%' }} />
        </div>
      )}

      {outline && !outlineBusy && (
        <div className="outline-box">
          <Markdown content={outline} className="prose compact" />
        </div>
      )}

      {!hasKey && (
        <button type="button" className="btn btn-ghost btn-block" onClick={onOpenKey}>
          Add a Gemini key to use this
        </button>
      )}

      {hasKey && (
        <div className="tool-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOutline}
            disabled={!ready || Boolean(busy)}
          >
            {outline ? 'Rebuild outline' : 'Build outline'}
            <IconSparkle size={15} />
          </button>
          {outline && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onDraftFromOutline}
              disabled={Boolean(busy)}
            >
              Write from this
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function RefineView({
  draft,
  busy,
  onRefine,
  custom,
  onCustom,
  hasKey,
  onOpenKey,
}: Props & { custom: string; onCustom: (value: string) => void }) {
  const disabled = !draft.trim() || Boolean(busy)
  const refining = busy === 'refine'

  return (
    <div className="tool-stack">
      <p className="tool-lead">
        One pass, one job. Each edit rewrites the draft and keeps the old version in
        History.
      </p>

      {!hasKey ? (
        <button type="button" className="btn btn-ghost btn-block" onClick={onOpenKey}>
          Add a Gemini key to use this
        </button>
      ) : (
        <>
          <div className="action-grid">
            {REFINE_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                className="action-tile"
                disabled={disabled}
                onClick={() => onRefine(action.instruction, action.label)}
              >
                <strong>{action.label}</strong>
                <span>{action.hint}</span>
              </button>
            ))}
          </div>

          <form
            className="custom-edit"
            onSubmit={(event) => {
              event.preventDefault()
              if (!custom.trim()) return
              onRefine(custom.trim(), 'Custom edit')
              onCustom('')
            }}
          >
            <label className="field">
              <span className="field-label">Your own instruction</span>
              <input
                type="text"
                value={custom}
                onChange={(event) => onCustom(event.target.value)}
                placeholder="e.g. Add a paragraph on the counterargument"
                disabled={disabled}
              />
            </label>
            <button
              type="submit"
              className="btn btn-ghost btn-sm"
              disabled={disabled || !custom.trim()}
            >
              Apply
            </button>
          </form>

          {refining && <p className="tool-live">Rewriting the draft…</p>}
        </>
      )}
    </div>
  )
}

function ReviewView({
  draft,
  review,
  busy,
  hasKey,
  onReview,
  onOpenKey,
}: Props) {
  const reviewing = busy === 'review'

  if (!hasKey) {
    return (
      <div className="tool-stack">
        <p className="tool-lead">Get a rubric-style read on the draft, with fixes.</p>
        <button type="button" className="btn btn-ghost btn-block" onClick={onOpenKey}>
          Add a Gemini key to use this
        </button>
      </div>
    )
  }

  return (
    <div className="tool-stack">
      <p className="tool-lead">
        A fair, plain read: scores for thesis, structure, evidence and clarity, plus
        what to fix.
      </p>

      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={onReview}
        disabled={!draft.trim() || Boolean(busy)}
      >
        <IconGauge size={15} />
        {reviewing ? 'Reading the draft…' : review ? 'Review again' : 'Review the draft'}
      </button>

      {reviewing && (
        <div className="skeleton small" aria-label="Reviewing draft">
          <span className="skeleton-line" style={{ width: '90%' }} />
          <span className="skeleton-line" style={{ width: '78%' }} />
          <span className="skeleton-line" style={{ width: '84%' }} />
        </div>
      )}

      {review && !reviewing && (
        <div className="review">
          <p className="review-verdict">{review.verdict}</p>

          <div className="scores">
            {review.scores.map((score) => (
              <div className="score-row" key={score.label}>
                <span className="score-label">{score.label}</span>
                <span className="score-track">
                  <span
                    className="score-fill"
                    style={{ width: `${Math.round((score.score / 10) * 100)}%` }}
                  />
                </span>
                <span className="score-value">{score.score}/10</span>
              </div>
            ))}
          </div>

          {review.fixes.length > 0 && (
            <div className="fixes">
              <span className="field-label">Fixes</span>
              <ol>
                {review.fixes.map((fix, index) => (
                  <li key={index}>{fix}</li>
                ))}
              </ol>
            </div>
          )}

          {review.nextStep && (
            <div className="next-step">
              <span className="field-label">Do this next</span>
              <p>{review.nextStep}</p>
            </div>
          )}
        </div>
      )}

      {!review && !reviewing && (
        <EmptyTool
          title={draft.trim() ? 'Ready when you are' : 'Nothing to review yet'}
          body={
            draft.trim()
              ? 'The review looks at the draft as it stands now, including any pending edits.'
              : 'Write or restore a draft first.'
          }
        />
      )}
    </div>
  )
}

function StatsView({ draft, busy }: { draft: string; busy: Busy }) {
  const stats = getStats(draft)
  const empty = stats.words === 0
  const grade = stats.grade

  return (
    <div className="tool-stack">
      <p className="tool-lead">
        Live counts for the draft. Reading time assumes 220 words a minute.
      </p>

      {empty ? (
        <EmptyTool
          title="No words yet"
          body="Counts fill in as soon as the essay starts to appear."
        />
      ) : (
        <>
          <dl className="stat-list">
            <div>
              <dt>Words</dt>
              <dd>{stats.words.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Sentences</dt>
              <dd>{stats.sentences}</dd>
            </div>
            <div>
              <dt>Paragraphs</dt>
              <dd>{stats.paragraphs}</dd>
            </div>
            <div>
              <dt>Average sentence</dt>
              <dd>{stats.avgSentence.toFixed(1)} words</dd>
            </div>
            <div>
              <dt>Reading time</dt>
              <dd>{Math.max(1, Math.ceil(stats.readingMinutes))} min</dd>
            </div>
            <div>
              <dt>Grade level</dt>
              <dd>{grade > 0 ? grade.toFixed(1) : '—'}</dd>
            </div>
          </dl>

          <div className="readability">
            <div className="readability-head">
              <span className="field-label">Readability</span>
              <span className="readability-band">
                {readabilityBand(stats.readability)} · {Math.round(stats.readability)}
              </span>
            </div>
            <span className="score-track tall">
              <span
                className="score-fill"
                style={{ width: `${Math.round(stats.readability)}%` }}
              />
            </span>
            <p className="fine-print">
              Flesch reading ease. Higher is easier: 60–70 reads like a good newspaper.
            </p>
          </div>

          {busy && <p className="tool-live">Counts update as the model writes.</p>}
        </>
      )}
    </div>
  )
}

function HistoryView({
  drafts,
  onRestore,
  onDelete,
  draft,
}: Props) {
  return (
    <div className="tool-stack">
      <p className="tool-lead">
        Finished drafts save here on their own. Restore one to keep working on it.
      </p>

      {drafts.length === 0 ? (
        <EmptyTool
          title="No saved drafts"
          body="A copy lands here every time an essay finishes, so nothing is lost."
        />
      ) : (
        <ul className="history-list">
          {drafts.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`history-item ${draft === item.text ? 'current' : ''}`}
                onClick={() => onRestore(item)}
              >
                <span className="history-title">{item.title}</span>
                <span className="history-meta">
                  {formatDate(item.createdAt)} · {item.words} words
                  {draft === item.text ? ' · open' : ''}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn history-delete"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.title}`}
                title="Delete draft"
              >
                <IconTrash size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {drafts.length > 0 && (
        <p className="fine-print">
          <IconRefresh size={13} /> Newest first. Up to 30 drafts stay on this device.
        </p>
      )}
    </div>
  )
}
