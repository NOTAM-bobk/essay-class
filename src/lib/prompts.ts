import type { Brief, Review, ReviewScore } from '../types'
import { typeLabel, lengthWords, toneLabel } from './options'

const STYLE_RULES = `House rules, always:
- Write finished prose a careful student could hand in. No preamble, no notes to the reader, no mention of being an AI.
- Open with one title line as an H1 markdown heading: "# Title". Do not add any other headings.
- Never use bullet lists, numbered lists, tables or code blocks inside the essay.
- Use plain punctuation. Avoid clichés such as "in today's world", "delve", "tapestry", "moreover" and "in conclusion" used as a crutch.
- Use concrete details and examples. Prefer short, clear sentences over long, padded ones.
- Never invent statistics, studies, quotes, dates or sources. If a specific figure would help but is uncertain, write around it or mark it [check].
- Bold text sparingly, at most once or twice in a whole essay.`

const CITATION_RULES: Record<Brief['citation'], string> = {
  none: 'Do not add a references list and do not use in-text citations.',
  mla:
    'End with a "References" section in MLA 9 style. Cite only real, well-known works you are confident exist. Never invent titles, authors, years or URLs.',
  apa:
    'End with a "References" section in APA 7 style and use author-date in-text citations. Cite only real, well-known works you are confident exist. Never invent titles, authors, years or URLs.',
  harvard:
    'End with a "References" section in Harvard style and use author-date in-text citations. Cite only real, well-known works you are confident exist. Never invent titles, authors, years or URLs.',
  chicago:
    'End with a "Bibliography" section in Chicago style and use numbered notes in the text. Cite only real, well-known works you are confident exist. Never invent titles, authors, years or URLs.',
}

export const DRAFT_SYSTEM = `You are Essay Class, an expert nonfiction writer and editor. You write clear, structured essays with a strong thesis and real substance. ${STYLE_RULES}`

export function buildEssayPrompt(brief: Brief, outline?: string): string {
  const words = lengthWords(brief.length)
  const topic = brief.topic.trim()
  const audience = brief.audience.trim() || 'a general reader who is new to the subject'
  const extra = brief.extra.trim()

  return `Write a ${typeLabel(brief.type).toLowerCase()} essay of about ${words} words.

Topic: ${topic}
Tone: ${toneLabel(brief.tone).toLowerCase()}
Audience: ${audience}
Length: about ${words} words, within 10% either side. Count carefully.

Requirements:
- State the central claim in the first paragraph and keep every paragraph tied to it.
- Build 3 to 5 body paragraphs, each with one clear point, evidence or an example, and a sentence that links forward.
- Close with a conclusion that does more than repeat the introduction: say what follows from the argument.
- Use paragraph breaks between every paragraph. Do not add section headings.
- ${CITATION_RULES[brief.citation]}
${extra ? `- Extra direction from the writer: ${extra}` : ''}
${outline ? `\nFollow this outline, keeping its order and its ideas:\n\n${outline}\n` : ''}
Return only the essay in markdown.`
}

export const OUTLINE_SYSTEM = `You plan essays. You return a compact markdown outline only, with no introduction and no commentary. ${STYLE_RULES.replace(
  '- Open with one title line as an H1 markdown heading: "# Title". Do not add any other headings.\n',
  '',
).replace(
  '- Never use bullet lists, numbered lists, tables or code blocks inside the essay.\n',
  '',
)}`

export function buildOutlinePrompt(brief: Brief): string {
  const words = lengthWords(brief.length)
  return `Plan a ${typeLabel(brief.type).toLowerCase()} essay of about ${words} words.

Topic: ${brief.topic.trim()}
Tone: ${toneLabel(brief.tone).toLowerCase()}
Audience: ${brief.audience.trim() || 'a general reader'}

Return this shape:
# Essay title
## Introduction
- hook idea
- thesis in one line
## Body paragraph 1 — short working label
- main point
- evidence or example
- link to the next point
(three to four body sections in total, each with 3 bullets)
## Conclusion
- what the essay proves
- why it matters

Keep every line short. Use markdown headings and bullets only.`
}

export const REFINE_SYSTEM = `You are a precise essay editor. You return the full edited essay and nothing else: no notes, no summary of changes, no headings you did not receive. Keep the writer's argument and the title. ${STYLE_RULES.replace(
  '- Open with one title line as an H1 markdown heading: "# Title". Do not add any other headings.\n',
  '',
)}`

export const REFINE_ACTIONS = [
  {
    id: 'shorten',
    label: 'Tighten',
    hint: 'Cut padding and sharpen every sentence',
    instruction:
      'Cut the essay by about 20% without losing any argument. Remove repetition, throat-clearing and weak qualifiers. Keep the structure and the title.',
  },
  {
    id: 'expand',
    label: 'Develop',
    hint: 'Add depth and a stronger example',
    instruction:
      'Add roughly 250 words of real substance: develop the thinnest body paragraph with a concrete example and a deeper explanation. Do not pad. Keep the title and overall shape.',
  },
  {
    id: 'evidence',
    label: 'Add reasoning',
    hint: 'Strengthen claims and counterpoints',
    instruction:
      'Strengthen the reasoning. Make each claim specific, answer the strongest counterargument in one body paragraph, and add a short warranted conclusion. Do not invent facts or sources.',
  },
  {
    id: 'simplify',
    label: 'Simplify',
    hint: 'Plain words, shorter sentences',
    instruction:
      'Rewrite in plainer English. Replace jargon and long clauses with common words and shorter sentences. Keep the argument, the title and the approximate length.',
  },
  {
    id: 'academic',
    label: 'Academic tone',
    hint: 'Formal, measured, precise',
    instruction:
      'Rewrite in a formal academic register: measured, precise and neutral. Remove contractions, slang and rhetorical questions. Keep the argument and title.',
  },
  {
    id: 'grammar',
    label: 'Proofread',
    hint: 'Fix grammar, keep the voice',
    instruction:
      'Proofread only. Fix grammar, spelling, punctuation and awkward phrasing. Do not change the argument, the structure, the title or the word choice unless it is wrong.',
  },
] as const

export function buildRefinePrompt(
  essay: string,
  instruction: string,
  citation: Brief['citation'],
): string {
  return `Edit this essay.

Instruction: ${instruction}
${citation === 'none' ? 'Keep any references section that already exists.' : CITATION_RULES[citation]}

Essay:
${essay}

Return the complete revised essay in markdown.`
}

export const REVIEW_SYSTEM = `You are a demanding but fair essay tutor. You judge the essay in front of you and give specific, actionable feedback. You never invent facts about the essay. You answer in JSON only.`

export function buildReviewPrompt(
  essay: string,
  brief: Brief,
): string {
  return `Review this ${typeLabel(brief.type).toLowerCase()} essay for the topic "${brief.topic.trim()}", aimed at ${brief.audience.trim() || 'a general reader'}.

Return JSON with this exact shape:
{
  "verdict": "two or three sentences on the essay as a whole",
  "scores": [
    { "label": "Thesis", "score": 0 },
    { "label": "Structure", "score": 0 },
    { "label": "Evidence", "score": 0 },
    { "label": "Clarity", "score": 0 }
  ],
  "fixes": ["specific fix", "specific fix", "specific fix"],
  "nextStep": "one concrete action to improve it next"
}
Every score is a whole number from 0 to 10. Give exactly those four score rows. Give three or four fixes. Be direct and concrete, and quote short phrases from the essay when it helps.

Essay:
${essay}`
}

export function parseReview(raw: string): Review {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()

  let data: unknown
  try {
    data = JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end <= start) {
      throw new Error('The review came back in an unexpected format. Try again.')
    }
    data = JSON.parse(cleaned.slice(start, end + 1))
  }

  const record = data as {
    verdict?: unknown
    scores?: unknown
    fixes?: unknown
    nextStep?: unknown
  }

  const scores: ReviewScore[] = Array.isArray(record.scores)
    ? record.scores
        .map((item) => {
          const row = item as { label?: unknown; score?: unknown }
          const score = Number(row.score)
          return {
            label: String(row.label ?? '').slice(0, 40) || 'Score',
            score: Number.isFinite(score) ? Math.max(0, Math.min(10, score)) : 0,
          }
        })
        .slice(0, 6)
    : []

  const fixes = Array.isArray(record.fixes)
    ? record.fixes.map((fix) => String(fix)).filter(Boolean).slice(0, 6)
    : []

  return {
    verdict: String(record.verdict ?? '').trim() || 'No verdict came back.',
    scores,
    fixes,
    nextStep: String(record.nextStep ?? '').trim(),
  }
}
