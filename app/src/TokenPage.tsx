
import { type Dispatch, type SetStateAction } from 'react'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import './App.css'

export const TokenPage = (tokenDraft: string,
    setTokenDraft: Dispatch<SetStateAction<string>>,
    setToken: Dispatch<SetStateAction<string | undefined>>) => {
    return <Paper className="token-card" elevation={3}>
        <TextField
            label="Provide token"
            value={tokenDraft}
            onChange={(event) => setTokenDraft(event.target.value)}
            fullWidth />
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
