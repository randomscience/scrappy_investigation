const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

export const DEFAULT_ROW_PROMPT =
  'You are a search assistant. Fill missing information in this row. Preserve existing values, do not guess, and use "Unknown" when information is unavailable.'

export type GeminiTokenUsage = {
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningTokens: number
  toolCallTokens: number
  totalTokens: number
}

export type GeminiResult = {
  text: string
  usage: GeminiTokenUsage
}

export type TokenCostData = {
  inputOrPrompt: number
  outputOrCandidate: number
  cachedInput: number
  reasoningOrThinking: number
  toolCall: number
}

export type GeminiModel = {
  name: string
  displayName: string
  description: string
  cost: TokenCostData
}

export function calculateGeminiRequestCost(
  usage: GeminiTokenUsage,
  cost: TokenCostData,
): number {
  const uncachedInputTokens = usage.inputTokens - usage.cachedInputTokens
  return (
    (uncachedInputTokens * cost.inputOrPrompt +
      usage.cachedInputTokens * cost.cachedInput +
      usage.outputTokens * cost.outputOrCandidate +
      usage.reasoningTokens * cost.reasoningOrThinking +
      usage.toolCallTokens * cost.toolCall) /
    1_000_000
  )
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

export async function askGemini(
  apiKey: string,
  prompt: string,
  model: string,
): Promise<GeminiResult> {
  if (!apiKey.trim()) {
    throw new Error('A Gemini API key is required.')
  }
  if (!prompt.trim()) {
    throw new Error('A prompt is required.')
  }

  const response = await fetch(`${GEMINI_API_URL}/${encodeURIComponent(model)}:generateContent`, {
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
  const inputTokens = parseTokenCount(usageMetadata.promptTokenCount, 'input')
  const cachedInputTokens =
    usageMetadata.cachedContentTokenCount === undefined
      ? 0
      : parseTokenCount(usageMetadata.cachedContentTokenCount, 'cached input')

  if (cachedInputTokens > inputTokens) {
    throw new Error('Gemini returned more cached input tokens than total input tokens.')
  }

  return {
    text,
    usage: {
      inputTokens,
      cachedInputTokens,
      outputTokens: parseTokenCount(usageMetadata.candidatesTokenCount, 'output'),
      reasoningTokens:
        usageMetadata.thoughtsTokenCount === undefined
          ? 0
          : parseTokenCount(usageMetadata.thoughtsTokenCount, 'reasoning'),
      toolCallTokens:
        usageMetadata.toolUsePromptTokenCount === undefined
          ? 0
          : parseTokenCount(usageMetadata.toolUsePromptTokenCount, 'tool call'),
      totalTokens: parseTokenCount(usageMetadata.totalTokenCount, 'total'),
    },
  }
}
