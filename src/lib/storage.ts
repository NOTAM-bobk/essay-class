import type { Brief, SavedDraft, Settings } from '../types'
import { DEFAULT_MODEL } from './options'

const SETTINGS_KEY = 'essay-class:settings:v1'
const DRAFTS_KEY = 'essay-class:drafts:v1'
const BRIEF_KEY = 'essay-class:brief:v1'
const DRAFT_KEY = 'essay-class:draft:v1'

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  model: DEFAULT_MODEL,
}

export const DEFAULT_BRIEF: Brief = {
  topic: '',
  type: 'argumentative',
  length: 'standard',
  tone: 'academic',
  audience: '',
  citation: 'none',
  extra: '',
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return { ...fallback, ...(JSON.parse(raw) as object) } as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or a full disk: the app still works without persistence.
  }
}

export function loadSettings(): Settings {
  return read(SETTINGS_KEY, DEFAULT_SETTINGS)
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings)
}

export function loadDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as SavedDraft[]) : []
  } catch {
    return []
  }
}

export function saveDrafts(drafts: SavedDraft[]): void {
  write(DRAFTS_KEY, drafts.slice(0, 30))
}

export function loadBrief(): Brief {
  return read(BRIEF_KEY, DEFAULT_BRIEF)
}

export function saveBrief(brief: Brief): void {
  write(BRIEF_KEY, brief)
}

export function loadDraft(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveDraft(draft: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, draft)
  } catch {
    // Ignore storage limits: the essay still lives in React state.
  }
}
