import { useEffect, useState } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import './App.css'
import { MainPage } from './MainPage'
import { TokenPage } from './TokenPage'
import { updateSettings, useSettings } from './settings'

function App() {
  const [tokenDraft, setTokenDraft] = useState('')
  const { apiKey, mode, primaryColor } = useSettings()
  const theme = createTheme({
    palette: {
      mode,
      
      primary: {
        main: primaryColor,
      },
    },
  })

  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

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
            {TokenPage(tokenDraft, setTokenDraft, (value) => updateSettings({ apiKey: value }))}
          </main>
        ) : (
          <main>
            <MainPage />
          </main>
        )}
      </div>
    </ThemeProvider>
  )
}

export default App