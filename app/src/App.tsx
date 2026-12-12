import { useEffect, useState } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import './App.css'
import { MainPage } from './MainPage'
import { TokenPage } from './TokenPage'
import { DEFAULT_ROW_PROMPT } from './engine/gemini'

function App() {
  const [apiKey, setApiKey] = useState<string | undefined>(undefined)
  const [tokenDraft, setTokenDraft] = useState('')
  const [geminiPrompt, setGeminiPrompt] = useState(
    () => localStorage.getItem('geminiPrompt') ?? DEFAULT_ROW_PROMPT,
  )
  const [mode, setMode] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('colorMode') === 'dark' ? 'dark' : 'light',
  )
  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: 'rgb(37, 99, 235)',
      },
    },
  })

  useEffect(() => {
    document.documentElement.dataset.theme = mode
    localStorage.setItem('colorMode', mode)
  }, [mode])

  useEffect(() => {
    localStorage.setItem('geminiPrompt', geminiPrompt)
  }, [geminiPrompt])

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = 'You may lose unsaved table data.'
    }

    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="app-theme" data-theme={mode}>

        {apiKey === undefined ? (
          <main className="token-page">
            {TokenPage(tokenDraft, setTokenDraft, setApiKey)}
          </main>
        ) : (

          <main>
            <MainPage
              apiKey={apiKey}
              onApiKeyChange={setApiKey}
              geminiPrompt={geminiPrompt}
              onGeminiPromptChange={setGeminiPrompt}
              mode={mode}
              onToggleTheme={() => setMode(mode === 'light' ? 'dark' : 'light')}
            />
          </main>
        )}
      </div>
    </ThemeProvider>
  )
}

export default App