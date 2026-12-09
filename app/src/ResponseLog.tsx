import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import { type GeminiResult } from './gemini'

export const ResponseLog = ({ geminiLog }: {
  geminiLog: GeminiResult[]

}) => {

  return <>
    <Typography variant="h6">Gemini response log</Typography>
    {[...geminiLog].reverse().map((val, index) => (
      <Alert key={index} severity="info" sx={{ mt: 2 }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 2,
            width: '100%',
          }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="subtitle2">
              Response {geminiLog.length - index}
            </Typography>
            <Box
              component="pre"
              sx={{ m: 0, fontFamily: 'inherit', whiteSpace: 'pre-wrap' }}
            >
              {val.text}
            </Box>
          </Box>

          <Box
            component="dl"
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr auto',
              columnGap: 1,
              rowGap: 0.5,
              m: 0,
              width: { xs: '100%', sm: 180 },
              alignSelf: { xs: 'flex-end', sm: 'flex-start' },
              flexShrink: 0,
            }}
          >
            <Typography component="dt" variant="caption">Input</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
              {val.usage.inputTokens}
            </Typography>
            <Typography component="dt" variant="caption">Cached input</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
              {val.usage.cachedInputTokens}
            </Typography>
            <Typography component="dt" variant="caption">Output</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
              {val.usage.outputTokens}
            </Typography>
            <Typography component="dt" variant="caption">Total</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
              {val.usage.totalTokens}
            </Typography>
          </Box>
        </Box>
      </Alert>
    ))}
  </>

}