import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import {

  type GeminiResult,
} from './engine/gemini'
import type { GeminiModel } from './engine/avaliableModels'
import { calculateGeminiRequestCost } from './engine/helpers'

const usdFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 10,
})

export type GeminiLogEntry =
  | { type: 'response'; result: GeminiResult; model: GeminiModel; responseNumber: number }
  | { type: 'error'; message: string }

export const ResponseLog = ({ geminiLog }: {
  geminiLog: GeminiLogEntry[]
}) => {
  return <>
    <Typography variant="h6">Log</Typography>
    {geminiLog.map((entry, index) => ({ entry, index })).reverse().map(({ entry, index }) => (
      entry.type === 'error' ? (
        <Alert key={index} severity="error" sx={{ mt: 2 }}>
          {entry.message}
        </Alert>
      ) : (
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
                Response {entry.responseNumber}
              </Typography>
              <Box
                component="pre"
                sx={{ m: 0, fontFamily: 'inherit', whiteSpace: 'pre-wrap' }}
              >
                {entry.result.text}
              </Box>
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" sx={{ display: 'block' }}>
                  Model: {entry.model.displayName}
                </Typography>

                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                  Query cost: {usdFormatter.format(
                    calculateGeminiRequestCost(entry.result.usage, entry.model.cost),
                  )}
                </Typography>
              </Box>
              {entry.result.sources && entry.result.sources.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    Sources
                  </Typography>
                  <Box component="ul" sx={{ mt: 0.5, mb: 0, pl: 2 }}>
                    {entry.result.sources.map((source) => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          {source.title}
                        </a>
                      </li>
                    ))}
                  </Box>
                </Box>
              )}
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
                {entry.result.usage.inputTokens}
              </Typography>
              <Typography component="dt" variant="caption">Cached input</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
                {entry.result.usage.cachedInputTokens}
              </Typography>
              <Typography component="dt" variant="caption">Output</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
                {entry.result.usage.outputTokens}
              </Typography>
              <Typography component="dt" variant="caption">Reasoning</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
                {entry.result.usage.reasoningTokens}
              </Typography>
              <Typography component="dt" variant="caption">Tool call</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
                {entry.result.usage.toolCallTokens}
              </Typography>
              <Typography component="dt" variant="caption">Total</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, textAlign: 'right' }}>
                {entry.result.usage.totalTokens}
              </Typography>
            </Box>
          </Box>
        </Alert>
      )
    ))}
  </>
}