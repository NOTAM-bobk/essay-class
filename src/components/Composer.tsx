import { useRef, useState } from 'react'
import type { Brief } from '../types'
import { CITATIONS, ESSAY_TYPES, LENGTHS, TONES, lengthWords } from '../lib/options'
import { IconChevron, IconKey, IconSparkle, IconStop } from './Icons'

interface Props {
  brief: Brief
  hasKey: boolean
  busy: boolean
  onChange: (patch: Partial<Brief>) => void
  onGenerate: () => void
  onStop: () => void
  onOpenKey: () => void
}

export function Composer({
  brief,
  hasKey,
  busy,
  onChange,
  onGenerate,
  onStop,
  onOpenKey,
}: Props) {
  const [advanced, setAdvanced] = useState(
    Boolean(brief.audience || brief.citation !== 'none' || brief.extra),
  )
  const promptRef = useRef<HTMLTextAreaElement>(null)

  return (
    <section className="panel composer" aria-labelledby="composer-title">
      <div className="composer-head">
        <div>
          <span className="eyebrow">New essay</span>
          <h1 id="composer-title">What should it be about?</h1>
        </div>
        {hasKey ? (
          <button className="chip chip-ok" onClick={onOpenKey} type="button">
            <span className="dot" />
            Gemini key ready
          </button>
        ) : (
          <button className="chip chip-warn" onClick={onOpenKey} type="button">
            <IconKey size={14} />
            Add Gemini key
          </button>
        )}
      </div>

      <label className="prompt-label">
        <span className="sr-only">Topic or instructions</span>
        <textarea
          ref={promptRef}
          className="prompt"
          value={brief.topic}
          onChange={(event) => onChange({ topic: event.target.value })}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
              event.preventDefault()
              onGenerate()
            }
          }}
          placeholder="e.g. Should city centres ban private cars? Argue yes, with a counterargument."
          rows={3}
          spellCheck
        />
      </label>

      <div className="control-row">
        <label className="field field-compact">
          <span className="field-label">Type</span>
          <span className="select-wrap">
            <select
              value={brief.type}
              onChange={(event) => onChange({ type: event.target.value as Brief['type'] })}
            >
              {ESSAY_TYPES.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </span>
        </label>

        <label className="field field-compact">
          <span className="field-label">Length</span>
          <span className="select-wrap">
            <select
              value={brief.length}
              onChange={(event) =>
                onChange({ length: event.target.value as Brief['length'] })
              }
            >
              {LENGTHS.map((length) => (
                <option key={length.id} value={length.id}>
                  {length.label} · {length.words}w
                </option>
              ))}
            </select>
          </span>
        </label>

        <label className="field field-compact">
          <span className="field-label">Tone</span>
          <span className="select-wrap">
            <select
              value={brief.tone}
              onChange={(event) => onChange({ tone: event.target.value as Brief['tone'] })}
            >
              {TONES.map((tone) => (
                <option key={tone.id} value={tone.id}>
                  {tone.label}
                </option>
              ))}
            </select>
          </span>
        </label>

        <button
          type="button"
          className={`more-toggle ${advanced ? 'open' : ''}`}
          onClick={() => setAdvanced((value) => !value)}
          aria-expanded={advanced}
        >
          More options
          <IconChevron size={15} />
        </button>
      </div>

      {advanced && (
        <div className="advanced">
          <label className="field">
            <span className="field-label">Audience</span>
            <input
              type="text"
              value={brief.audience}
              onChange={(event) => onChange({ audience: event.target.value })}
              placeholder="e.g. a first-year politics class"
            />
          </label>

          <label className="field">
            <span className="field-label">Citations</span>
            <span className="select-wrap">
              <select
                value={brief.citation}
                onChange={(event) =>
                  onChange({ citation: event.target.value as Brief['citation'] })
                }
              >
                {CITATIONS.map((citation) => (
                  <option key={citation.id} value={citation.id}>
                    {citation.label}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="field field-wide">
            <span className="field-label">Extra direction</span>
            <textarea
              rows={2}
              value={brief.extra}
              onChange={(event) => onChange({ extra: event.target.value })}
              placeholder="Sources to lean on, a structure to follow, or an argument to handle."
            />
          </label>
        </div>
      )}

      <div className="composer-foot">
        <p className="composer-hint">
          About {lengthWords(brief.length)} words
          <span aria-hidden="true"> · </span>
          written from your brief
        </p>
        {busy ? (
          <button type="button" className="btn btn-stop" onClick={onStop}>
            <IconStop size={15} />
            Stop
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-write" onClick={onGenerate}>
            <IconSparkle size={17} />
            Write essay
          </button>
        )}
      </div>
    </section>
  )
}
