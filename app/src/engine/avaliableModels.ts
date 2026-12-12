
import type { GeminiResult } from './gemini'
import { askGemini } from './gemini'
import { askGeminiWithClassicScraping, askGeminiWithWebResearch } from './gemini_with_web_search'

export type TokenCostData = {
    inputOrPrompt: number
    outputOrCandidate: number
    cachedInput: number
    reasoningOrThinking: number
    toolCall: number
}
export type GeminiTokenUsage = {
    inputTokens: number
    cachedInputTokens: number
    outputTokens: number
    reasoningTokens: number
    toolCallTokens: number
    totalTokens: number
}
export type GeminiModel = {
    id: string
    name: string
    displayName: string
    description: string
    cost: TokenCostData
    usedFunction: (apiKey: string, prompt: string) => Promise<GeminiResult>
}


// TODO make entry point function that takes column names and row values as input 
// and returns row data, and log <- log can be a info or error
// 
export const availableModels: GeminiModel[] = [
    {
        id: 'gemini-3.6-flash',
        name: 'gemini-3.6-flash',
        displayName: 'gemini-3.6-flash',
        description: 'General work LLM, best for some stuff',
        cost: {
            inputOrPrompt: 0.75,       // Increases to 1.50 on Jan 1, 2027
            outputOrCandidate: 3.75,   // Increases to 7.50 on Jan 1, 2027
            cachedInput: 0.075,        // Increases to 0.15 on Jan 1, 2027 (+ storage fee)
            reasoningOrThinking: 3.75, // Billed as output tokens (7.50 on Jan 1, 2027)
            toolCall: 0,               // 0 for custom functions; 14 per 1K grounded search queries after 5K free/mo
        },
        usedFunction: (apiKey, prompt) => askGemini(apiKey, prompt, 'gemini-3.6-flash'),
    },
    {
        id: 'gemini-4-hydrogen',
        name: 'gemini-4-hydrogen',
        displayName: 'gemini-4-hydrogen',
        description: 'Better for research',
        cost: {
            inputOrPrompt: 1.50,
            outputOrCandidate: 7.50,
            cachedInput: 0.075,        // Implicit caching only
            reasoningOrThinking: 7.50, // Billed as output tokens
            toolCall: 0,               // 0 for custom functions; 14 per 1K grounded search queries after 5K free/mo
        },
        usedFunction: (apiKey, prompt) => askGemini(apiKey, prompt, 'gemini-4-hydrogen'),
    },
    {
        id: 'gemini-4-hydrogen-web-research',
        name: 'gemini-4-hydrogen',
        displayName: 'gemini-4-hydrogen with web research',
        description: 'Searches for source links, uses llm to read page, then formats the answer.',
        cost: {
            inputOrPrompt: 1.50,
            outputOrCandidate: 7.50,
            cachedInput: 0.075,
            reasoningOrThinking: 7.50,
            toolCall: 0,
        },
        usedFunction: (apiKey, prompt) =>
            askGeminiWithWebResearch(apiKey, prompt, 'gemini-4-hydrogen'),
    },
    {
        id: 'gemini-4-hydrogen-classic-scrap',
        name: 'gemini-4-hydrogen',
        displayName: 'gemini-4-hydrogen with classic scrapping',
        description: 'Searches for source links, uses classic scraping to read pages, then formats the answer.',
        cost: {
            inputOrPrompt: 1.50,
            outputOrCandidate: 7.50,
            cachedInput: 0.075,
            reasoningOrThinking: 7.50,
            toolCall: 0,
        },
        usedFunction: (apiKey, prompt) =>
            askGeminiWithClassicScraping(apiKey, prompt, 'gemini-4-hydrogen'),
    },
]