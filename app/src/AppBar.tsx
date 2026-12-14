import { useState } from 'react'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import MuiAppBar from '@mui/material/AppBar'
import TextField from '@mui/material/TextField'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import SettingsIcon from '@mui/icons-material/Settings'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import logo from './assets/logo_only_squares_241_margin_5.png'
import { updateSettings, useSettings } from './settings'

const darkTextFieldTheme = createTheme({ palette: { mode: 'dark' } })

const toColorInputValue = (color: string) => {
  const hexMatch = color.match(/^#([0-9a-f]{6})$/i)
  if (hexMatch) return `#${hexMatch[1].toLowerCase()}`

  const rgbMatch = color.match(
    /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i,
  )
  if (rgbMatch) {
    const channels = rgbMatch.slice(1).map(Number)
    if (channels.every((channel) => channel <= 255)) {
      return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
    }
  }

  return '#2563eb'
}

export const Settings = (
  {
    settingsOpen,
    setSettingsOpen,
    saveSettings,
    setPromptDraft,
    promptDraft,
    enableAdditionalVerificationDraft,
    setEnableAdditionalVerificationDraft,
    primaryColorDraft,
    setPrimaryColorDraft,
  }: {
    settingsOpen: boolean,
    setSettingsOpen: (val: boolean) => void,
    saveSettings: () => void,
    setPromptDraft: (val: string) => void
    promptDraft: string
    enableAdditionalVerificationDraft: boolean
    setEnableAdditionalVerificationDraft: (val: boolean) => void
    primaryColorDraft: string
    setPrimaryColorDraft: (val: string) => void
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
      
      <FormControlLabel
        sx={{ mt: 2, alignItems: 'flex-start' }}
        control={
          <Checkbox
            checked={enableAdditionalVerificationDraft}
            onChange={(event) => setEnableAdditionalVerificationDraft(event.target.checked)}
          />
        }
        label="Enable additional verification"
      />
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', ml: 4 }}
      >
        Run a second AI review before applying proposed changes to populated cells. 
      </Typography>
      <TextField
        label="Primary theme color"
        type="color"
        value={primaryColorDraft}
        onChange={(event) => setPrimaryColorDraft(event.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        sx={{ mt: 2, width: 220 }}
      />
    </DialogContent>
    <DialogActions>
      <Button onClick={() => setSettingsOpen(false)}>Cancel</Button>
      <Button variant="contained" onClick={saveSettings}>Save</Button>
    </DialogActions>
  </Dialog>

}

export const AppBar = () => {
  const {
    apiKey,
    geminiPrompt,
    enableAdditionalVerification,
    mode,
    primaryColor,
  } = useSettings()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [promptDraft, setPromptDraft] = useState(geminiPrompt)
  const [enableAdditionalVerificationDraft, setEnableAdditionalVerificationDraft] =
    useState(enableAdditionalVerification)
  const [primaryColorDraft, setPrimaryColorDraft] = useState(
    () => toColorInputValue(primaryColor),
  )

  const openSettings = () => {
    setPromptDraft(geminiPrompt)
    setEnableAdditionalVerificationDraft(enableAdditionalVerification)
    setPrimaryColorDraft(toColorInputValue(primaryColor))
    setSettingsOpen(true)
  }

  const saveSettings = () => {
    updateSettings({
      geminiPrompt: promptDraft,
      enableAdditionalVerification: enableAdditionalVerificationDraft,
      primaryColor: primaryColorDraft,
    })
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
              value={apiKey ?? ''}
              onChange={(event) => updateSettings({ apiKey: event.target.value })}
              sx={{ minWidth: 260 }}
            />
          </ThemeProvider>
          <div className="app-bar-spacer" />
          <Tooltip title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}>
            <IconButton
              color="inherit"
              aria-label={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              onClick={() => updateSettings({ mode: mode === 'light' ? 'dark' : 'light' })}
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
        enableAdditionalVerificationDraft={enableAdditionalVerificationDraft}
        setEnableAdditionalVerificationDraft={setEnableAdditionalVerificationDraft}
        primaryColorDraft={primaryColorDraft}
        setPrimaryColorDraft={setPrimaryColorDraft}
      />

    </>
  )
}



