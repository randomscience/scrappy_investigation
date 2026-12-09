import { useState, type ChangeEvent, type DragEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

export const FileDrop = (
    {
        fileName,
        handleDrop,
        handleFileChange
    }

        : {

            fileName: String | undefined,
            handleDrop: (event: DragEvent<HTMLElement>) => void,
            handleFileChange: (event: ChangeEvent<HTMLInputElement>) => void,
        }) => {

    const [isDragging, setIsDragging] = useState(false)
    const [isLoading, setIsLoading] = useState(false)

    return <><Box
        component="section"
        aria-label="Excel file upload"

        onDragOver={(event) => {
            event.preventDefault()
            setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        sx={{
            border: '2px dashed',
            borderColor: isDragging ? 'primary.main' : 'divider',
            borderRadius: 2,
            bgcolor: isDragging ? 'action.hover' : 'background.paper',
            p: 4,
            textAlign: 'center',
        }}
    >
        <Box sx={{ mb: 2 }}>
            {isLoading
                ? 'Reading spreadsheet…'
                : fileName
                    ? `Loaded: ${fileName}`
                    : 'Drag and drop an Excel file here'}
        </Box>
        <Button component="label" variant="contained" disabled={isLoading}>
            Choose Excel file
            <input
                hidden
                type="file"
                accept=".xlsx,.xls,.xlsm,.xlsb"
                onChange={(val) => {
                    setIsLoading(true)
                    handleFileChange(val)
                }}
            />
        </Button>
    </Box></>;

}