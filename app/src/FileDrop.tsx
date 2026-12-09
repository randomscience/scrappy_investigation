import { type ChangeEvent, type DragEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

export const FileDrop = (
    {
        isLoading,
        isDragging,
        fileName,
        setIsDragging,
        handleDrop,
        fileInputRef,
        handleFileChange
    }

        : {
            isLoading: boolean,
            isDragging: boolean,
            fileName: String | undefined,
            setIsDragging: (value: React.SetStateAction<boolean>) => void,
            handleDrop: (event: DragEvent<HTMLElement>) => void,
            fileInputRef: React.RefObject<HTMLInputElement | null>,
            handleFileChange: (event: ChangeEvent<HTMLInputElement>) => void,
        }) => {
    return <><Box
        component="section"
        aria-label="Excel file upload"
        aria-busy={isLoading}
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
                ref={fileInputRef}
                hidden
                type="file"
                accept=".xlsx,.xls,.xlsm,.xlsb"
                onChange={handleFileChange}
            />
        </Button>
    </Box></>;

}