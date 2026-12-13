import { useSyncExternalStore } from 'react'
import { DEFAULT_ROW_PROMPT } from './engine/gemini'

export type AppSettings = {
  apiKey: string | undefined
  geminiPrompt: string
  enableAdditionalVerification: boolean
  mode: 'light' | 'dark'
  primaryColor: string
}

let settings: AppSettings = {
  apiKey: undefined,
  geminiPrompt: localStorage.getItem('geminiPrompt') ?? DEFAULT_ROW_PROMPT,
  enableAdditionalVerification:
    localStorage.getItem('enableAdditionalVerification') === 'true',
  mode: localStorage.getItem('colorMode') === 'dark' ? 'dark' : 'light',
  primaryColor: localStorage.getItem('primaryColor') ?? 'rgb(37, 99, 235)',
}

const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getSettings = () => settings

export const updateSettings = (updates: Partial<AppSettings>) => {
  settings = { ...settings, ...updates }

  if (updates.geminiPrompt !== undefined) {
    localStorage.setItem('geminiPrompt', settings.geminiPrompt)
  }
  if (updates.enableAdditionalVerification !== undefined) {
    localStorage.setItem(
      'enableAdditionalVerification',
      String(settings.enableAdditionalVerification),
    )
  }
  if (updates.mode !== undefined) {
    localStorage.setItem('colorMode', settings.mode)
  }
  if (updates.primaryColor !== undefined) {
    localStorage.setItem('primaryColor', settings.primaryColor)
  }

  listeners.forEach((listener) => listener())
}

export const useSettings = () =>
  useSyncExternalStore(subscribe, getSettings, getSettings)
