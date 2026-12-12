import type { GeminiTokenUsage, TokenCostData } from "./avaliableModels"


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

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseTokenCount(value: unknown, field: string): number {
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


export function getApiErrorMessage(payload: unknown): string | undefined {
    if (!isRecord(payload)) return undefined

    const apiError = payload.error
    if (isRecord(apiError) && typeof apiError.message === 'string') {
        return apiError.message
    }
}