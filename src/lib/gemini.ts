import type { ModelOption } from '../types'

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta'

export class GeminiError extends Error {
  status: number

  constructor(message: string, status = 0) {
    super(message)
    this.name = 'GeminiError'
    this.status = status
  }
}

export interface GenerateOptions {
  apiKey: string
  model: string
  prompt: string
  system: string
  temperature?: number
  maxTokens?: number
  json?: boolean
  signal?: AbortSignal
  onDelta?: (delta: string) => void
}

function errorMessage(status: number, detail: string): string {
  const base =
    status === 400
      ? 'Google rejected the request. Check that the API key is valid and that the chosen model is available to you.'
      : status === 401 || status === 403
        ? 'This API key cannot use the Gemini API. Make a new key in Google AI Studio and try again.'
        : status === 404
          ? 'This model is not available to your key. Pick another model in the top bar.'
          : status === 429
            ? 'You hit the Gemini rate limit. Wait a moment and try again.'
            : status >= 500
              ? 'Google had a problem. Wait a moment and try again.'
              : 'The request failed.'
  return detail ? `${base} ${detail}` : base
}

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: { message?: string }
    }
    return data.error?.message ?? ''
  } catch {
    return ''
  }
}

function textFromPayload(payload: unknown): string {
  const data = payload as {
    candidates?: {
      content?: { parts?: { text?: string; thought?: boolean }[] }
      finishReason?: string
    }[]
    promptFeedback?: { blockReason?: string }
  }

  const block = data.promptFeedback?.blockReason
  if (block) {
    throw new GeminiError(
      'Google blocked this request. Change the topic or remove sensitive details and try again.',
    )
  }

  const candidate = data.candidates?.[0]
  const parts = candidate?.content?.parts ?? []
  return parts
    .filter((part) => part.thought !== true && typeof part.text === 'string')
    .map((part) => part.text as string)
    .join('')
}

/** Stream generated text and report each delta as it arrives. */
export async function streamText(options: GenerateOptions): Promise<string> {
  const {
    apiKey,
    model,
    prompt,
    system,
    temperature = 0.85,
    maxTokens = 8192,
    signal,
    onDelta,
  } = options

  const response = await fetch(
    `${API_ROOT}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      }),
    },
  )

  if (!response.ok) {
    const detail = await readError(response)
    throw new GeminiError(errorMessage(response.status, detail), response.status)
  }

  if (!response.body) {
    throw new GeminiError('This browser cannot stream the response. Try another browser.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  const consume = (rawEvent: string) => {
    const data = rawEvent
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n')
    if (!data || data === '[DONE]') return

    let payload: unknown
    try {
      payload = JSON.parse(data)
    } catch {
      return
    }

    const chunk = textFromPayload(payload)
    if (chunk) {
      full += chunk
      onDelta?.(chunk)
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split(/\r?\n\r?\n/)
    buffer = events.pop() ?? ''
    for (const event of events) consume(event)
  }

  if (buffer.trim()) consume(buffer)

  if (!full.trim()) {
    throw new GeminiError(
      'The model sent an empty reply. Choose another model or make the topic more specific.',
    )
  }

  return full.trim()
}

/** One-shot generation for outlines, reviews and rewrites. */
export async function generateText(options: GenerateOptions): Promise<string> {
  const {
    apiKey,
    model,
    prompt,
    system,
    temperature = 0.7,
    maxTokens = 8192,
    json = false,
    signal,
  } = options

  const response = await fetch(
    `${API_ROOT}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          ...(json ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    },
  )

  if (!response.ok) {
    const detail = await readError(response)
    throw new GeminiError(errorMessage(response.status, detail), response.status)
  }

  const data = (await response.json()) as unknown
  const text = textFromPayload(data)
  if (!text.trim()) {
    throw new GeminiError('The model sent an empty reply. Try again.')
  }
  return text.trim()
}

export async function listModels(apiKey: string): Promise<ModelOption[]> {
  const response = await fetch(
    `${API_ROOT}/models?pageSize=100&key=${encodeURIComponent(apiKey)}`,
  )

  if (!response.ok) {
    const detail = await readError(response)
    throw new GeminiError(errorMessage(response.status, detail), response.status)
  }

  const data = (await response.json()) as {
    models?: {
      name?: string
      displayName?: string
      supportedGenerationMethods?: string[]
    }[]
  }

  const blocked = /(tts|image|live|embedding|embed|omni|veo|imagen|audio|native)/i

  const models = (data.models ?? [])
    .filter((model) => {
      const id = model.name?.replace(/^models\//, '') ?? ''
      return (
        id.startsWith('gemini') &&
        (model.supportedGenerationMethods ?? []).includes('generateContent') &&
        !blocked.test(id)
      )
    })
    .map((model) => ({
      id: model.name!.replace(/^models\//, ''),
      label: (model.displayName ?? model.name ?? '').replace(/^models\//, ''),
    }))

  const seen = new Set<string>()
  return models.filter((model) => {
    if (seen.has(model.id)) return false
    seen.add(model.id)
    return true
  })
}
