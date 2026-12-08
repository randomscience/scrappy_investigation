import { type AppBarProps, AppBar } from './AppBar';
import { ExcelUploadTable } from './ExcelUploadTable'

export const MainPage = ({
  apiKey,
  onApiKeyChange,
  geminiPrompt,
  onGeminiPromptChange,
  mode,
  onToggleTheme,
}: AppBarProps) => {

  return <>
    <AppBar
      apiKey={apiKey}
      onApiKeyChange={onApiKeyChange}
      geminiPrompt={geminiPrompt}
      onGeminiPromptChange={onGeminiPromptChange}
      mode={mode}
      onToggleTheme={onToggleTheme} />
    <ExcelUploadTable apiKey={apiKey} geminiPrompt={geminiPrompt} />
  </>;

};
