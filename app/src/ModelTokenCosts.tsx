import { Fragment } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { TokenCostData } from './engine/avaliableModels';


const costTypes: { key: keyof TokenCostData; label: string }[] = [
  { key: 'inputOrPrompt', label: 'Input / prompt' },
  { key: 'outputOrCandidate', label: 'Output / candidate' },
  { key: 'cachedInput', label: 'Cached input' },
  { key: 'reasoningOrThinking', label: 'Reasoning / thinking' },
  { key: 'toolCall', label: 'Tool call' },
]

export const ModelTokenCosts = ({ cost }: { cost: TokenCostData }) => (
  <Box
    component="dl"
    sx={{
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      columnGap: 1,
      rowGap: 0.5,
      m: 0,
    }}
  >
    {costTypes.map(({ key, label }) => (
      <Fragment key={key}>
        <Typography component="dt" variant="caption">
          {label}
        </Typography>
        <Typography
          component="dd"
          variant="caption"
          sx={{ m: 0, textAlign: 'right', fontWeight: 600 }}
        >
          ${cost[key]} / 1M tokens
        </Typography>
      </Fragment>
    ))}
  </Box>
)
