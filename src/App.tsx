import { useCallback, useEffect, useRef, useState } from 'react'
import type { Brief, ModelOption, Review, SavedDraft, Settings, ToolTab } from './types'
import { DEFAULT_MODEL, FALLBACK_MODELS } from './lib/options'
import { loadBrief, loadDraft, loadDrafts, loadSettings, saveBrief, saveDraft, saveDrafts, saveSettings } from './lib/storage'
import { GeminiError, generateText, listModels, streamText } from './lib/gemini'
import { DRAFT_SYSTEM, OUTLINE_SYSTEM, REFINE_SYSTEM, REVIEW_SYSTEM, buildEssayPrompt, buildOutlinePrompt, buildRefinePrompt, buildReviewPrompt, parseReview } from './lib/prompts'
import { getStats, titleFromMarkdown } from './lib/text'
import { copyText, downloadMarkdown, printEssay } from './lib/export'
import { Composer } from './components/Composer'
import { DraftPanel } from './components/DraftPanel'
import { KeyDialog } from './components/KeyDialog'
import { ToolsPanel } from './components/ToolsPanel'
import { IconFeather, IconKey } from './components/Icons'

type Busy = 'draft' | 'outline' | 'refine' | 'review' | null

function stripFences(text: string): string {
  return text
    .replace(/^\s*```(?:markdown|md)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function errorText(error: unknown): string {
  if (error instanceof GeminiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Try again.'
}

function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [sessionKey, setSessionKey] = useState('')
  const [models, setModels] = useState<ModelOption[]>(FALLBACK_MODELS)
  const [brief, setBrief] = useState<Brief>(() => loadBrief())
  const [draft, setDraft] = useState<string>(() => loadDraft())
  const [previous, setPrevious] = useState('')
  const [outline, setOutline] = useState('')
  const [review, setReview] = useState<Review | null>(null)
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => loadDrafts())
  const [tab, setTab] = useState<ToolTab>('outline')
  const [busy, setBusy] = useState<Busy>(null)
  const [draftError, setDraftError] = useState('')
  const [toolError, setToolError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toast, setToast] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const apiKey = settings.apiKey || sessionKey
  const hasKey = apiKey.length > 0

  useEffect(() => {
    saveSettings({ apiKey: settings.apiKey, model: settings.model })
  }, [settings])

  useEffect(() => {
    saveBrief(brief)
  }, [brief])

  useEffect(() => {
    saveDraft(draft)
  }, [draft])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!apiKey) return
    let cancelled = false
    listModels(apiKey)
      .then((found) => {
        if (cancelled || found.length === 0) return
        setModels(found)
        setSettings((current) => {
          if (found.some((model) => model.id === current.model)) return current
          const fallback = found.find((model) => model.id === DEFAULT_MODEL) ?? found[0]
          return { ...current, model: fallback.id }
        })
      })
      .catch(() => {
        // Keep the fallback list; the real call will surface any key problem.
      })
    return () => {
      cancelled = true
    }
  }, [apiKey])

  const pushHistory = useCallback((text: string) => {
    if (text.trim().length < 20) return
    const entry: SavedDraft = {
      id: makeId(),
      title: titleFromMarkdown(text),
      text,
      createdAt: Date.now(),
      words: getStats(text).words,
    }
    setDrafts((current) => {
      const next = [entry, ...current.filter((item) => item.text !== text)].slice(0, 30)
      saveDrafts(next)
      return next
    })
  }, [])

  const handleBrief = useCallback((patch: Partial<Brief>) => {
    setBrief((current) => ({ ...current, ...patch }))
  }, [])

  const writeEssay = useCallback(
    async (fromOutline = false) => {
      if (busy) return
      if (!apiKey) {
        setDialogOpen(true)
        setToast('Add your Gemini key to start writing')
        return
      }
      if (!brief.topic.trim()) {
        setDraftError('Add a topic first. One sentence is enough.')
        return
      }

      setDraftError('')
      setToolError('')
      setPrevious(draft.trim() ? draft : '')
      setDraft('')
      setReview(null)
      setBusy('draft')

      const controller = new AbortController()
      abortRef.current = controller
      let received = ''

      try {
        const text = await streamText({
          apiKey,
          model: settings.model,
          prompt: buildEssayPrompt(brief, fromOutline ? outline : undefined),
          system: DRAFT_SYSTEM,
          temperature: 0.85,
          signal: controller.signal,
          onDelta: (delta) => {
            received += delta
            setDraft(received)
          },
        })
        const clean = stripFences(text)
        setDraft(clean)
        pushHistory(clean)
      } catch (error) {
        if (isAbort(error)) {
          const partial = stripFences(received)
          if (partial) pushHistory(partial)
          setToast('Writing stopped')
        } else {
          setDraftError(errorText(error))
        }
      } finally {
        setBusy(null)
        abortRef.current = null
      }
    },
    [apiKey, brief, busy, draft, outline, pushHistory, settings.model],
  )

  const stopWriting = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const buildOutline = useCallback(async () => {
    if (busy) return
    if (!apiKey) {
      setDialogOpen(true)
      return
    }
    if (!brief.topic.trim()) {
      setToolError('Add a topic in the composer first.')
      return
    }
    setToolError('')
    setBusy('outline')
    try {
      const text = await generateText({
        apiKey,
        model: settings.model,
        prompt: buildOutlinePrompt(brief),
        system: OUTLINE_SYSTEM,
        temperature: 0.6,
        maxTokens: 2048,
      })
      setOutline(stripFences(text))
    } catch (error) {
      setToolError(errorText(error))
    } finally {
      setBusy(null)
    }
  }, [apiKey, brief, busy, settings.model])

  const refineDraft = useCallback(
    async (instruction: string, label: string) => {
      if (busy) return
      if (!draft.trim()) {
        setToolError('Write or restore a draft first.')
        return
      }
      if (!apiKey) {
        setDialogOpen(true)
        return
      }
      setToolError('')
      setBusy('refine')
      const before = draft
      setPrevious(before)
      try {
        const text = await generateText({
          apiKey,
          model: settings.model,
          prompt: buildRefinePrompt(before, instruction, brief.citation),
          system: REFINE_SYSTEM,
          temperature: 0.45,
        })
        const clean = stripFences(text)
        setDraft(clean)
        setReview(null)
        pushHistory(clean)
        setToast(`${label} applied`)
      } catch (error) {
        setToolError(errorText(error))
      } finally {
        setBusy(null)
      }
    },
    [apiKey, brief.citation, busy, draft, pushHistory, settings.model],
  )

  const runReview = useCallback(async () => {
    if (busy) return
    if (!draft.trim()) {
      setToolError('There is nothing to review yet.')
      return
    }
    if (!apiKey) {
      setDialogOpen(true)
      return
    }
    setToolError('')
    setReview(null)
    setBusy('review')
    try {
      const raw = await generateText({
        apiKey,
        model: settings.model,
        prompt: buildReviewPrompt(draft, brief),
        system: REVIEW_SYSTEM,
        temperature: 0.3,
        maxTokens: 2048,
        json: true,
      })
      setReview(parseReview(raw))
    } catch (error) {
      setToolError(errorText(error))
    } finally {
      setBusy(null)
    }
  }, [apiKey, brief, busy, draft, settings.model])

  const handleCopy = useCallback(async () => {
    try {
      await copyText(draft)
      setToast('Essay copied')
    } catch {
      setToast('Copy failed. Select the text and copy it by hand.')
    }
  }, [draft])

  const handleRestore = useCallback(
    (item: SavedDraft) => {
      if (draft.trim()) setPrevious(draft)
      setDraft(item.text)
      setReview(null)
      setToast('Draft restored')
    },
    [draft],
  )

  const handleDelete = useCallback((id: string) => {
    setDrafts((current) => {
      const next = current.filter((item) => item.id !== id)
      saveDrafts(next)
      return next
    })
    setToast('Draft deleted')
  }, [])

  const saveKey = useCallback(
    (key: string, model: string, found: ModelOption[], remember: boolean) => {
      setModels(found.length ? found : FALLBACK_MODELS)
      if (remember) {
        setSettings({ apiKey: key, model })
        setSessionKey('')
      } else {
        setSettings({ apiKey: '', model })
        setSessionKey(key)
      }
      setToast('Key saved. You are ready to write.')
    },
    [],
  )

  const chooseModel = useCallback((model: string) => {
    setSettings((current) => ({ ...current, model }))
  }, [])

  const pickExample = useCallback((topic: string) => {
    setBrief((current) => ({ ...current, topic }))
    setDraftError('')
    window.setTimeout(() => {
      document.querySelector<HTMLTextAreaElement>('.prompt')?.focus()
    }, 30)
  }, [])

  return (
    <div className="app">
      <a className="skip-link" href="#composer-title">
        Skip to the essay composer
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="/" aria-label="Essay Class home">
            <span className="brand-mark">
              <IconFeather size={17} />
            </span>
            <span className="brand-name">
              essay_class <span className="brand-net">:network</span>
            </span>
          </a>

          <div className="topbar-right">
            {hasKey && (
              <label className="model-pick">
                <span className="model-pick-label">Model</span>
                <span className="select-wrap select-slim">
                  <select
                    value={settings.model}
                    onChange={(event) => chooseModel(event.target.value)}
                    aria-label="Gemini model"
                  >
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.label}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            )}
            <button
              type="button"
              className={`btn btn-key ${hasKey ? 'btn-ghost' : 'btn-amber'}`}
              onClick={() => setDialogOpen(true)}
            >
              <IconKey size={16} />
              {hasKey ? 'API key' : 'Add API key'}
            </button>
          </div>
        </div>
      </header>

      <main className="layout">
        <div className="stage">
          <Composer
            brief={brief}
            hasKey={hasKey}
            busy={busy === 'draft'}
            onChange={handleBrief}
            onGenerate={() => void writeEssay()}
            onStop={stopWriting}
            onOpenKey={() => setDialogOpen(true)}
          />
          <DraftPanel
            draft={draft}
            busy={busy === 'draft'}
            error={draftError}
            canUndo={Boolean(previous)}
            onUndo={() => {
              setDraft(previous)
              setPrevious('')
              setToast('Went back one version')
            }}
            onCopy={() => void handleCopy()}
            onDownload={() => downloadMarkdown(draft)}
            onPrint={() => printEssay(draft)}
            onPickExample={pickExample}
            onDismissError={() => setDraftError('')}
          />
        </div>

        <aside className="rail">
          <ToolsPanel
            tab={tab}
            onTab={setTab}
            brief={brief}
            draft={draft}
            outline={outline}
            review={review}
            drafts={drafts}
            busy={busy}
            error={toolError}
            hasKey={hasKey}
            onOutline={() => void buildOutline()}
            onDraftFromOutline={() => void writeEssay(true)}
            onRefine={(instruction, label) => void refineDraft(instruction, label)}
            onReview={() => void runReview()}
            onRestore={handleRestore}
            onDelete={handleDelete}
            onOpenKey={() => setDialogOpen(true)}
          />
        </aside>
      </main>

      <footer className="foot">
        <span>Essay Class</span>
        <span className="foot-dot" aria-hidden="true" />
        <span>Runs on your Gemini key</span>
        <span className="foot-dot" aria-hidden="true" />
        <span>Nothing leaves your browser except the request</span>
      </footer>

      {dialogOpen && (
        <KeyDialog
          apiKey={apiKey}
          model={settings.model}
          onClose={() => setDialogOpen(false)}
          onSave={saveKey}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
