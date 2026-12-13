export type EssayType =
  | 'argumentative'
  | 'expository'
  | 'persuasive'
  | 'analytical'
  | 'comparative'
  | 'narrative'

export type EssayTone = 'academic' | 'clear' | 'persuasive' | 'conversational'

export type LengthId = 'short' | 'standard' | 'long' | 'extended'

export type CitationStyle = 'none' | 'mla' | 'apa' | 'harvard' | 'chicago'

export interface Brief {
  topic: string
  type: EssayType
  length: LengthId
  tone: EssayTone
  audience: string
  citation: CitationStyle
  extra: string
}

export interface Settings {
  apiKey: string
  model: string
}

export interface ModelOption {
  id: string
  label: string
}

export interface SavedDraft {
  id: string
  title: string
  text: string
  createdAt: number
  words: number
}

export interface ReviewScore {
  label: string
  score: number
}

export interface Review {
  verdict: string
  scores: ReviewScore[]
  fixes: string[]
  nextStep: string
}

export type ToolTab = 'outline' | 'refine' | 'review' | 'stats' | 'history'

export interface EssayStats {
  words: number
  characters: number
  sentences: number
  paragraphs: number
  avgSentence: number
  readingMinutes: number
  readability: number
  grade: number
}
