import type { GeminiTokenUsage, } from "./avaliableModels"
import { getApiErrorMessage, isRecord, parseTokenCount } from "./helpers"

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
const GEMINI_INTERACTIONS_API_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'

export const DEFAULT_ROW_PROMPT =
  'You are a search assistant. Fill missing information in this row. Preserve existing values unless reliable evidence supports a more accurate or complete value. Do not guess, and use "Unknown" when information is unavailable.'


export type GeminiResult = {
  text: string
  usage: GeminiTokenUsage
  sources?: GeminiSource[]
  researchNotes?: string
}

export type GeminiSource = {
  title: string
  url: string
}


type GeminiInteractionTool = { type: 'google_search' | 'url_context' }

type GeminiInteractionResult = GeminiResult & {
  payload: Record<string, unknown>
}

export function getInteractionText(payload: Record<string, unknown>): string {
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text
  }

  if (Array.isArray(payload.steps)) {
    const text = payload.steps
      .filter(
        (step): step is Record<string, unknown> =>
          isRecord(step) && step.type === 'model_output',
      )
      .flatMap((step) =>
        Array.isArray(step.content)
          ? step.content.flatMap((block) =>
            isRecord(block) && block.type === 'text' && typeof block.text === 'string'
              ? [block.text]
              : [],
          )
          : [],
      )
      .join('')

    if (text.trim()) return text
  }

  throw new Error('Gemini research returned no response text.')
}

export async function askGeminiInteraction(
  apiKey: string,
  prompt: string,
  model: string,
  tools: GeminiInteractionTool[],
): Promise<GeminiInteractionResult> {
  const response = await fetch(GEMINI_INTERACTIONS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({ model, input: prompt, tools }),
  })

  const payload: unknown = await response.json()

  if (!response.ok) {
    const message = getApiErrorMessage(payload)
    throw new Error(message ?? `Gemini research failed with status ${response.status}.`)
  }

  if (!isRecord(payload) || !isRecord(payload.usage)) {
    throw new Error('Gemini research returned invalid usage metadata.')
  }

  const usageMetadata = payload.usage
  const inputTokens = parseTokenCount(usageMetadata.total_input_tokens, 'input')
  const cachedInputTokens =
    usageMetadata.total_cached_tokens === undefined
      ? 0
      : parseTokenCount(usageMetadata.total_cached_tokens, 'cached input')

  if (cachedInputTokens > inputTokens) {
    throw new Error('Gemini research returned more cached input tokens than total input tokens.')
  }

  return {
    text: getInteractionText(payload),
    payload,
    usage: {
      inputTokens,
      cachedInputTokens,
      outputTokens: parseTokenCount(usageMetadata.total_output_tokens, 'output'),
      reasoningTokens:
        usageMetadata.total_thought_tokens === undefined
          ? 0
          : parseTokenCount(usageMetadata.total_thought_tokens, 'reasoning'),
      toolCallTokens:
        usageMetadata.total_tool_use_tokens === undefined
          ? 0
          : parseTokenCount(usageMetadata.total_tool_use_tokens, 'tool call'),
      totalTokens: parseTokenCount(usageMetadata.total_tokens, 'total'),
    },
  }
}

export function getSources(payload: Record<string, unknown>, text: string): GeminiSource[] {
  const sources: GeminiSource[] = []
  const addSource = (value: unknown, title?: unknown) => {
    if (typeof value !== 'string') return

    try {
      const url = new URL(value)
      if (
        url.protocol === 'http:' ||
        url.protocol === 'https:'
      ) {
        url.hash = ''
        url.search = ''
        url.pathname = url.pathname.replace(/\/+$/, '') || '/'

        const normalizedUrl = url.href
        if (sources.some((source) => source.url === normalizedUrl)) return

        sources.push({
          title: typeof title === 'string' && title.trim() ? title : url.hostname,
          url: normalizedUrl,
        })
      }
    } catch {
      return
    }
  }

  if (Array.isArray(payload.steps)) {
    for (const step of payload.steps) {
      if (!isRecord(step) || !Array.isArray(step.content)) continue

      for (const block of step.content) {
        if (!isRecord(block) || !Array.isArray(block.annotations)) continue

        for (const annotation of block.annotations) {
          if (isRecord(annotation) && annotation.type === 'url_citation') {
            addSource(annotation.url, annotation.title)
          }
        }
      }
    }
  }

  const urlPattern = /https?:\/\/[^\s"'<>]+/gi
  let match = urlPattern.exec(text)
  while (match) {
    addSource(match[0].replace(/[),.;\]]+$/, ''))
    match = urlPattern.exec(text)
  }

  return sources.slice(0, 5)
}

export function addGeminiUsage(...usages: GeminiTokenUsage[]): GeminiTokenUsage {
  return usages.reduce(
    (total, usage) => ({
      inputTokens: total.inputTokens + usage.inputTokens,
      cachedInputTokens: total.cachedInputTokens + usage.cachedInputTokens,
      outputTokens: total.outputTokens + usage.outputTokens,
      reasoningTokens: total.reasoningTokens + usage.reasoningTokens,
      toolCallTokens: total.toolCallTokens + usage.toolCallTokens,
      totalTokens: total.totalTokens + usage.totalTokens,
    }),
    {
      inputTokens: 0,
      cachedInputTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      toolCallTokens: 0,
      totalTokens: 0,
    },
  )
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
