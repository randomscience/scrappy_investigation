const GEMINI_MODEL = 'gemini-3.6-flash'
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export const DEFAULT_ROW_PROMPT =
  'You are a search assistant. Fill missing information in this row. Preserve existing values, do not guess, and use "Unknown" when information is unavailable.'

export type GeminiTokenUsage = {
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  totalTokens: number
}

export type GeminiResult = {
  text: string
  usage: GeminiTokenUsage
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseTokenCount(value: unknown, field: string): number {
  const count =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN

  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error(`Gemini returned an invalid ${field} token count.`)
  }

  return count
}

function getApiErrorMessage(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const apiError = payload.error
  if (isRecord(apiError) && typeof apiError.message === 'string') {
    return apiError.message
  }
}

export async function askGeminiFlash(apiKey: string, prompt: string): Promise<GeminiResult> {
  if (!apiKey.trim()) {
    throw new Error('A Gemini API key is required.')
  }
  if (!prompt.trim()) {
    throw new Error('A prompt is required.')
  }

  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  })

  const payload: unknown = await response.json()

  if (!response.ok) {
    const message = getApiErrorMessage(payload)
    throw new Error(message ?? `Gemini request failed with status ${response.status}.`)
  }

  if (!isRecord(payload) || !Array.isArray(payload.candidates)) {
    throw new Error('Gemini returned an invalid response.')
  }

  const firstCandidate: unknown = payload.candidates[0]
  if (!isRecord(firstCandidate) || !isRecord(firstCandidate.content)) {
    throw new Error('Gemini returned no response content.')
  }

  const parts: unknown = firstCandidate.content.parts
  if (!Array.isArray(parts)) {
    throw new Error('Gemini returned no response text.')
  }

  const text = parts
    .map((part: unknown) =>
      isRecord(part) && typeof part.text === 'string' ? part.text : '',
    )
    .join('')

  if (!text.trim()) {
    throw new Error('Gemini returned no response text.')
  }

  if (!isRecord(payload.usageMetadata)) {
    throw new Error('Gemini did not return token usage metadata.')
  }

  const usageMetadata = payload.usageMetadata
  return {
    text,
    usage: {
      inputTokens: parseTokenCount(usageMetadata.promptTokenCount, 'input'),
      cachedInputTokens:
        usageMetadata.cachedContentTokenCount === undefined
          ? 0
          : parseTokenCount(usageMetadata.cachedContentTokenCount, 'cached input'),
      outputTokens: parseTokenCount(usageMetadata.candidatesTokenCount, 'output'),
      totalTokens: parseTokenCount(usageMetadata.totalTokenCount, 'total'),
    },
  }
}
