import type {
  CitationStyle,
  EssayTone,
  EssayType,
  LengthId,
} from '../types'

export const ESSAY_TYPES: { id: EssayType; label: string; hint: string }[] = [
  {
    id: 'argumentative',
    label: 'Argumentative',
    hint: 'Take a side and defend it with evidence',
  },
  {
    id: 'expository',
    label: 'Expository',
    hint: 'Explain a subject clearly and fairly',
  },
  {
    id: 'persuasive',
    label: 'Persuasive',
    hint: 'Win the reader over with reasons',
  },
  {
    id: 'analytical',
    label: 'Analytical',
    hint: 'Break a text, idea or event into parts',
  },
  {
    id: 'comparative',
    label: 'Comparative',
    hint: 'Weigh two things against each other',
  },
  {
    id: 'narrative',
    label: 'Narrative',
    hint: 'Tell a true story with a point',
  },
]

export const TONES: { id: EssayTone; label: string; hint: string }[] = [
  { id: 'academic', label: 'Academic', hint: 'Formal, measured, no contractions' },
  { id: 'clear', label: 'Clear', hint: 'Plain and direct, easy to follow' },
  { id: 'persuasive', label: 'Persuasive', hint: 'Confident, driven, vivid' },
  { id: 'conversational', label: 'Conversational', hint: 'Warm, human, light touch' },
]

export const LENGTHS: { id: LengthId; label: string; words: number }[] = [
  { id: 'short', label: 'Short', words: 500 },
  { id: 'standard', label: 'Standard', words: 800 },
  { id: 'long', label: 'Long', words: 1200 },
  { id: 'extended', label: 'Extended', words: 1600 },
]

export const CITATIONS: { id: CitationStyle; label: string }[] = [
  { id: 'none', label: 'No citations' },
  { id: 'mla', label: 'MLA' },
  { id: 'apa', label: 'APA' },
  { id: 'harvard', label: 'Harvard' },
  { id: 'chicago', label: 'Chicago' },
]

export const DEFAULT_MODEL = 'gemini-3.8-flash'

export const FALLBACK_MODELS = [
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon' },
  { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
]

export const EXAMPLE_TOPICS = [
  'Should city centres ban private cars?',
  'How the printing press changed who could read',
  'Is remote work good for early-career workers?',
]

export function lengthWords(id: LengthId): number {
  return LENGTHS.find((item) => item.id === id)?.words ?? 800
}

export function typeLabel(id: EssayType): string {
  return ESSAY_TYPES.find((item) => item.id === id)?.label ?? id
}

export function toneLabel(id: EssayTone): string {
  return TONES.find((item) => item.id === id)?.label ?? id
}
