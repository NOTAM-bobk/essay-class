import { useEffect, useRef, useState } from 'react'
import type { ModelOption } from '../types'
import { FALLBACK_MODELS, DEFAULT_MODEL } from '../lib/options'
import { GeminiError, listModels } from '../lib/gemini'
import {
  IconAlert,
  IconArrowRight,
  IconCheck,
  IconClose,
  IconExternal,
  IconEye,
  IconEyeOff,
  IconKey,
} from './Icons'

interface Props {
  apiKey: string
  model: string
  onClose: () => void
  onSave: (
    apiKey: string,
    model: string,
    models: ModelOption[],
    remember: boolean,
  ) => void
}

export function KeyDialog({ apiKey, model, onClose, onSave }: Props) {
  const [key, setKey] = useState(apiKey)
  const [chosenModel, setChosenModel] = useState(model || DEFAULT_MODEL)
  const [visible, setVisible] = useState(false)
  const [remember, setRemember] = useState(true)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const [models, setModels] = useState<ModelOption[]>(FALLBACK_MODELS)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  async function handleCheck() {
    const trimmed = key.trim()
    if (!trimmed) {
      setError('Paste your Gemini API key first.')
      return
    }
    setChecking(true)
    setError('')
    setVerified(false)
    try {
      const found = await listModels(trimmed)
      setModels(found.length ? found : FALLBACK_MODELS)
      if (found.length && !found.some((item) => item.id === chosenModel)) {
        setChosenModel(found[0].id)
      }
      setVerified(true)
    } catch (err) {
      if (err instanceof GeminiError && err.status >= 400 && err.status < 500) {
        setError(err.message)
      } else {
        setError('We could not reach Google to check the key. You can still save it.')
      }
    } finally {
      setChecking(false)
    }
  }

  function commit() {
    const trimmed = key.trim()
    if (!trimmed) {
      setError('Paste your Gemini API key first.')
      return
    }
    onSave(trimmed, chosenModel, models, remember)
    onClose()
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="key-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-head">
          <span className="dialog-icon">
            <IconKey size={20} />
          </span>
          <div>
            <h2 id="key-title">Connect Gemini</h2>
            <p>Essay Class runs on your own Google AI Studio key.</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <IconClose size={18} />
          </button>
        </div>

        <div className="dialog-body">
          <a
            className="studio-link"
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
          >
            Get a free key in Google AI Studio
            <IconExternal size={15} />
          </a>

          <label className="field">
            <span className="field-label">API key</span>
            <span className="secret-input">
              <input
                ref={inputRef}
                type={visible ? 'text' : 'password'}
                value={key}
                onChange={(event) => {
                  setKey(event.target.value)
                  setVerified(false)
                  setError('')
                }}
                placeholder="AIza…"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                className="reveal-btn"
                onClick={() => setVisible((value) => !value)}
                aria-label={visible ? 'Hide key' : 'Show key'}
              >
                {visible ? <IconEyeOff size={17} /> : <IconEye size={17} />}
              </button>
            </span>
          </label>

          <label className="field">
            <span className="field-label">Model</span>
            <span className="select-wrap">
              <select
                value={chosenModel}
                onChange={(event) => setChosenModel(event.target.value)}
              >
                {models.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span>
              Remember this key on this device
              <small>It is stored in this browser only. If you untick this, the key clears when you close the tab.</small>
            </span>
          </label>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleCheck}
              disabled={checking}
            >
              {checking ? 'Checking…' : 'Test key'}
            </button>
            <button type="button" className="btn btn-primary" onClick={commit}>
              Save key
              <IconArrowRight size={16} />
            </button>
          </div>

          {verified && (
            <p className="inline-note ok">
              <IconCheck size={15} /> Key works. {models.length} models found.
            </p>
          )}
          {error && (
            <p className="inline-note bad" role="alert">
              <IconAlert size={15} /> {error}
            </p>
          )}
          <p className="fine-print">
            Your key is used once per request, straight from your browser to
            generativelanguage.googleapis.com. No server sees it.
          </p>
        </div>
      </div>
    </div>
  )
}
