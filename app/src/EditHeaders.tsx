import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'

export type HeaderDraft = {
    id: number
    name: string
    sourceIndex: number | null
}

export const EditHeaders = ({
    isHeaderEditorOpen,
    saveHeaders,
    headers
}: {
    isHeaderEditorOpen: boolean,
    saveHeaders: (newHeaders: HeaderDraft[]) => void,
    headers: string[]
}) => {
    const nextHeaderId = useRef(0)

    const [headerDraft, setHeaderDraft] = useState<HeaderDraft[]>(
        headers.map((name, sourceIndex) => ({
            id: nextHeaderId.current++,
            name,
            sourceIndex,
        })),

    )

    const addHeader = () => {
        const id = nextHeaderId.current++
        setHeaderDraft((current) => [
            ...current,
            { id, name: `Column ${current.length + 1}`, sourceIndex: null },
        ])
    }

    const handleSaveHeaders = () => {
        saveHeaders(headerDraft)
        setHeaderDraft((current) =>
            current.map((header, sourceIndex) => ({ ...header, sourceIndex })),
        )
    }

    return <Dialog
        open={isHeaderEditorOpen}
        onClose={handleSaveHeaders}
        fullWidth
        maxWidth="sm"
    >
        <DialogTitle>Edit table headers</DialogTitle>
        <DialogContent dividers>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {headerDraft.map((header, index) => (
                    <Box key={header.id} sx={{ display: 'flex', gap: 1 }}>
                        <TextField
                            label={`Column ${index + 1}`}
                            value={header.name}
                            onChange={(event) => {
                                const name = event.target.value
                                setHeaderDraft((current) =>
                                    current.map((item) =>
                                        item.id === header.id ? { ...item, name } : item,
                                    ),
                                )
                            }}
                            fullWidth
                        />
                        <IconButton
                            aria-label={`Delete column ${index + 1}`}
                            onClick={() =>
                                setHeaderDraft((current) =>
                                    current.filter((item) => item.id !== header.id),
                                )
                            }
                        >
                            <DeleteOutlineIcon />
                        </IconButton>
                    </Box>
                ))}
                <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addHeader}
                >
                    Add column
                </Button>
            </Box>
        </DialogContent>
        <DialogActions>
            <Button variant="contained" onClick={handleSaveHeaders}>
                Done
            </Button>
        </DialogActions>
    </Dialog>

}
