import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MuiAppBar from '@mui/material/AppBar'
import TextField from '@mui/material/TextField'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import SettingsIcon from '@mui/icons-material/Settings'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import logo from './assets/logo_only_squares_241_margin_5.png'

const darkTextFieldTheme = createTheme({ palette: { mode: 'dark' } })

export const Settings = (
  {
    settingsOpen,
    setSettingsOpen,
    saveSettings,
    setPromptDraft,
    promptDraft
  }: {
    settingsOpen: boolean,
    setSettingsOpen: (val: boolean) => void,
    saveSettings: () => void,
    setPromptDraft: (val: string) => void
    promptDraft: string
  }) => {
  return <Dialog
    open={settingsOpen}
    onClose={() => setSettingsOpen(false)}
    fullWidth
    maxWidth="md"
  >
    <DialogTitle>Gemini settings</DialogTitle>
    <DialogContent>
      <TextField
        autoFocus
        label="Prompt"
        value={promptDraft}
        onChange={(event) => setPromptDraft(event.target.value)}
        helperText="Table row data and the required JSON output format are appended automatically."
        multiline
        minRows={6}
        fullWidth
        sx={{ mt: 1 }}
      />
    </DialogContent>
    <DialogActions>
      <Button onClick={() => setSettingsOpen(false)}>Cancel</Button>
      <Button variant="contained" onClick={saveSettings}>Save</Button>
    </DialogActions>
  </Dialog>

}

export type AppBarProps = {
  apiKey: string
  onApiKeyChange: (apiKey: string) => void
  geminiPrompt: string
  onGeminiPromptChange: (prompt: string) => void
  mode: 'light' | 'dark'
  onToggleTheme: () => void
}

export const AppBar = ({
  apiKey,
  onApiKeyChange,
  geminiPrompt,
  onGeminiPromptChange,
  mode,
  onToggleTheme,
}: AppBarProps) => {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [promptDraft, setPromptDraft] = useState(geminiPrompt)

  const openSettings = () => {
    setPromptDraft(geminiPrompt)
    setSettingsOpen(true)
  }

  const saveSettings = () => {
    onGeminiPromptChange(promptDraft)
    setSettingsOpen(false)
  }

  return (
    <>
      <MuiAppBar position="static">
        <Toolbar sx={{ gap: 2 }}>
          <img
            src={logo}
            alt=""
            style={{
              width: 50,
              height: 50,
              objectFit: 'contain',
              filter: 'brightness(0) invert(1)',
            }}
          />
          <ThemeProvider theme={darkTextFieldTheme}>
            <TextField
              label="API key"
              type="text"
              size="small"
              value={apiKey}
              onChange={(event) => onApiKeyChange(event.target.value)}
              sx={{ minWidth: 260 }}
            />
          </ThemeProvider>
          <div className="app-bar-spacer" />
          <Tooltip title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}>
            <IconButton
              color="inherit"
              aria-label={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              onClick={onToggleTheme}
            >
              {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Gemini settings">
            <IconButton
              color="inherit"
              aria-label="Gemini settings"
              onClick={openSettings}
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </MuiAppBar>

      <Settings
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        saveSettings={saveSettings}
        setPromptDraft={setPromptDraft}
        promptDraft={promptDraft}
      />

    </>
  )
}



