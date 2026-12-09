import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

import { askGeminiFlash, type GeminiResult } from './gemini'
import { EditHeaders, type HeaderDraft } from './EditHeaders'
import { FileDrop } from './FileDrop'
import { TableDisplay } from './TableDisplay'
import { ResponseLog } from './ResponseLog'



function isCellValue(value: unknown): value is string | number | boolean | null {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
}

function isCellValueArray(value: unknown): value is (string | number | boolean | null)[] {
  return Array.isArray(value) && value.every(isCellValue)
}

type ExcelUploadTableProps = {
  apiKey: string
  geminiPrompt: string
}

export function ExcelUploadTable({ apiKey, geminiPrompt }: ExcelUploadTableProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isAskingGemini,] = useState(false)

  const [error, setError] = useState<string>()

  const [geminiLog, setGeminiLog] = useState<GeminiResult[]>([])

  const [fileName, setFileName] = useState<string>()
  const [headers, setHeaders] = useState<string[]>([])

  const [isHeaderEditorOpen, setIsHeaderEditorOpen] = useState(false)
  const [rows, setRows] = useState<string[][]>([])

  const [editedRows, setEditedRows] = useState<number[]>([])
  const isBusy = editedRows.length != 0 || isExporting || isAskingGemini

  const loadWorkbook = async (file: File) => {
    setError(undefined)
    setGeminiLog([])
    setFileName(undefined)
    setHeaders([])
    setRows([])
    setIsLoading(true)

    try {
      if (!/\.(xlsx|xls|xlsm|xlsb)$/i.test(file.name)) {
        throw new Error('Choose an Excel file (.xlsx, .xls, .xlsm, or .xlsb).')
      }

      const XLSX = await import('xlsx')
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const firstSheetName = workbook.SheetNames[0]
      const worksheet = firstSheetName ? workbook.Sheets[firstSheetName] : undefined
      if (!worksheet) {
        throw new Error('The workbook does not contain a worksheet.')
      }

      const sheetRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
        header: 1,
        defval: '',
        raw: false,
      })
      const columnCount = sheetRows.reduce(
        (maximum, row) => Math.max(maximum, row.length),
        0,
      )
      if (columnCount === 0) {
        throw new Error('The first worksheet is empty.')
      }

      const columnHeaders = Array.from({ length: columnCount }, (_, index) => {
        const value = sheetRows[0]?.[index]
        return value === undefined || value === null || value === ''
          ? `Column ${index + 1}`
          : String(value)
      })

      setFileName(file.name)
      setHeaders(columnHeaders)
      setRows(
        sheetRows.slice(1).map((row) =>
          columnHeaders.map((_, index) => String(row[index] ?? '')),
        ),
      )
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to read the Excel file.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) void loadWorkbook(file)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) void loadWorkbook(file)
  }

  const downloadTable = async () => {
    setError(undefined)
    setIsExporting(true)

    try {
      const XLSX = await import('xlsx')
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows])
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Table')
      const outputName = fileName?.replace(/\.[^.]+$/, '') || 'table'
      XLSX.writeFile(workbook, `${outputName}.xlsx`)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? `Unable to export the table: ${caughtError.message}`
          : 'Unable to export the table.',
      )
    } finally {
      setIsExporting(false)
    }
  }

  const clearTable = () => {
    setError(undefined)
    setGeminiLog([])
    setFileName(undefined)
    setHeaders([])
    setRows([])
  }

  const openHeaderEditor = () => {
    setIsHeaderEditorOpen(true)
  }

  const saveHeaders = (newHeaders: HeaderDraft[]) => {
    setHeaders(newHeaders.map((header) => header.name))
    setRows((currentRows) =>
      currentRows.map((row) =>
        newHeaders.map((header) =>
          header.sourceIndex === null ? '' : row[header.sourceIndex] ?? '',
        ),
      ),
    )
    setIsHeaderEditorOpen(false)
  }


  const askGeminiAboutRow = async (rowIndex: number) => {

    const row = rows[rowIndex]
    if (!row) return

    setEditedRows((currentRows) => [...currentRows, rowIndex])

    setError(undefined)
    try {
      const rowDetails = JSON.stringify({ headers, values: row })
      const prompt = [
        geminiPrompt.trim(),
        `Return ONLY a JSON array with exactly ${headers.length} values in the same order as these column names: ${JSON.stringify(headers)}.`,
        rowDetails,
      ].filter(Boolean).join('\n\n')

      const geminiResult: GeminiResult = await askGeminiFlash(apiKey, prompt)

      const jsonResponse = geminiResult.text
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
      const parsedRow: unknown = JSON.parse(jsonResponse)

      if (!isCellValueArray(parsedRow) || parsedRow.length !== headers.length) {
        throw new Error('Gemini returned row data in an unexpected format.')
      }

      const updatedRow = parsedRow.map((value) => String(value ?? ''))

      setRows((currentRows) =>
        currentRows.map((currentRow, index) =>
          index === rowIndex ? updatedRow : currentRow,
        ),
      )
      setGeminiLog((currentLog) => [
        ...currentLog,
        geminiResult
      ])
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? `Gemini row request failed: ${caughtError.message}`
          : 'Gemini row request failed.',
      )
    } finally {
      setEditedRows((currentRows) =>
        currentRows.filter((editedRowIndex) => editedRowIndex !== rowIndex),
      )
    }
  }


  return (
    <Box sx={{ mx: 'auto', p: { xs: 2, md: 4 }, width: '100%' }}>
      {fileName === undefined &&
        (
          <FileDrop
            isLoading={isLoading}
            isDragging={isDragging}
            fileName={fileName}
            setIsDragging={setIsDragging}
            handleDrop={handleDrop}
            fileInputRef={fileInputRef}
            handleFileChange={handleFileChange}
          />

        )}

      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

      {fileName !== undefined && (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
            <Button
              variant="outlined"
              color="error"
              onClick={clearTable}
              disabled={isBusy}
            >
              Clear table
            </Button>
            <Button
              variant="outlined"
              onClick={openHeaderEditor}
              disabled={isBusy}
            >
              Edit headers
            </Button>

            <Button
              variant="contained"
              onClick={downloadTable}
              disabled={isBusy}
            >
              {isExporting ? 'Preparing download…' : 'Download table'}
            </Button>
          </Box>
          <TableDisplay
            headers={headers}
            rows={rows}
            setRows={setRows}
            onAskAI={askGeminiAboutRow}
            isBusyIndices={editedRows}
          />

          <Alert severity="warning" sx={{ mt: 2 }}>
            AI-generated content may be inaccurate or incomplete; verify it before
            relying on it. Using AI on a row sends that row&apos;s data to Google
            Gemini. Avoid sending sensitive or confidential information.
          </Alert>

          {geminiLog.length > 0 && (
            <ResponseLog
              geminiLog={geminiLog}
            />
          )}

          <EditHeaders
            isHeaderEditorOpen={isHeaderEditorOpen}
            headers={headers}
            saveHeaders={saveHeaders}
          />

        </>
      )}
    </Box>
  )
}
