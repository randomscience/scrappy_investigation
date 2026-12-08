
import { type Dispatch, type SetStateAction } from 'react'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import './App.css'
import Link from '@mui/material/Link'

export const TokenPage = (tokenDraft: string,
    setTokenDraft: Dispatch<SetStateAction<string>>,
    setToken: Dispatch<SetStateAction<string | undefined>>) => {
    return <Paper className="token-card" elevation={3}>

        <TextField
            label="Provide API Key"
            value={tokenDraft}
            onChange={(event) => setTokenDraft(event.target.value)}
            fullWidth />
        <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mt: 1, textAlign: 'left' }}
        >
            Application uses geminiAI to research and generate missing information.
            To use this feature, provide your own{' '}
        </Typography>
        <Link
            href="https://ai.google.dev/gemini-api/docs/api-key"
            target="_blank"
            rel="noopener noreferrer"
        >
            API token
        </Link>
        <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mt: 1, textAlign: 'left' }}
        >
            or ak admin for his...
        </Typography>

        <Button
            variant="contained"
            onClick={() => setToken(tokenDraft)}
            sx={{ mt: 2 }}
            fullWidth
        >
            Accept
        </Button>
    </Paper>
}
