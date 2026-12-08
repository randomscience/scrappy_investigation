import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { askGeminiFlash, type GeminiResult, type GeminiTokenUsage } from './gemini'

type HeaderDraft = {
  id: number
  name: string
  sourceIndex: number | null
}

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

function getLinkHref(value: string): string | undefined {
  const trimmedValue = value.trim()
  const candidate = /^https?:\/\//i.test(trimmedValue)
    ? trimmedValue
    : /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#][^\s]*)?$/i.test(
      trimmedValue,
    )
      ? `https://${trimmedValue}`
      : undefined

  if (!candidate) return undefined

  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : undefined
  } catch {
    return undefined
  }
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
  const [isAskingGemini, setIsAskingGemini] = useState(false)
  const [loadingRowIndex, setLoadingRowIndex] = useState<number | null>(null)
  const [error, setError] = useState<string>()

  const [geminiResponse, setGeminiResponse] = useState<string>()
  const [geminiUsage, setGeminiUsage] = useState<GeminiTokenUsage>()
  const [fileName, setFileName] = useState<string>()
  const [headers, setHeaders] = useState<string[]>([])

  const [isHeaderEditorOpen, setIsHeaderEditorOpen] = useState(false)
  const [rows, setRows] = useState<string[][]>([])

  const loadWorkbook = async (file: File) => {
    setError(undefined)
    setGeminiResponse(undefined)
    setGeminiUsage(undefined)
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
    setGeminiResponse(undefined)
    setGeminiUsage(undefined)
    setFileName(undefined)
    setHeaders([])
    setRows([])
  }

  const openHeaderEditor = () => {
    // setHeaderDraft(
    //   headers.map((name, sourceIndex) => ({
    //     id: nextHeaderId.current++,
    //     name,
    //     sourceIndex,
    //   })),
    // )
    setIsHeaderEditorOpen(true)
  }

  // const addHeader = () => {
  //   const id = nextHeaderId.current++
  //   setHeaderDraft((current) => [
  //     ...current,
  //     { id, name: `Column ${current.length + 1}`, sourceIndex: null },
  //   ])
  // }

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

    setError(undefined)
    setGeminiResponse(undefined)
    setGeminiUsage(undefined)
    setLoadingRowIndex(rowIndex)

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
      setGeminiResponse(geminiResult.text)
      setGeminiUsage(geminiResult.usage)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? `Gemini row request failed: ${caughtError.message}`
          : 'Gemini row request failed.',
      )
    } finally {
      setLoadingRowIndex(null)
    }
  }

  const isBusy = isExporting || isAskingGemini || loadingRowIndex !== null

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
          {geminiResponse && (
            <Alert severity="info" sx={{ mt: 2 }}>
              <Box
                component="pre"
                sx={{ m: 0, fontFamily: 'inherit', whiteSpace: 'pre-wrap' }}
              >
                {geminiResponse}
              </Box>
              {geminiUsage && (
                <Box sx={{ mt: 1, fontSize: '0.875rem' }}>
                  Input tokens: {geminiUsage.inputTokens}
                  {' · '}Cached input tokens: {geminiUsage.cachedInputTokens}
                  {' · '}Output tokens: {geminiUsage.outputTokens}
                  {' · '}Total tokens: {geminiUsage.totalTokens}
                </Box>
              )}
            </Alert>
          )}
          <TableDisplay
            headers={headers}
            rows={rows}
            setRows={setRows}
            loadingRowIndex={loadingRowIndex}
            onAskAI={askGeminiAboutRow}
            isBusy={isBusy}
          />
          <Alert severity="warning" sx={{ mt: 2 }}>
            AI-generated content may be inaccurate or incomplete; verify it before
            relying on it. Using AI on a row sends that row&apos;s data to Google
            Gemini. Avoid sending sensitive or confidential information.
          </Alert>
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

  return <Dialog
    open={isHeaderEditorOpen}
    onClose={saveHeaders}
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
      <Button variant="contained" onClick={() => saveHeaders(headerDraft)}>
        Done
      </Button>
    </DialogActions>
  </Dialog>

}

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


export const TableDisplay = ({
  headers,
  rows,
  setRows,
  loadingRowIndex,
  onAskAI,
  isBusy,
}: {
  headers: string[]
  rows: string[][]
  setRows: (value: React.SetStateAction<string[][]>) => void
  loadingRowIndex: number | null
  onAskAI: (rowIndex: number) => void
  isBusy: boolean

}) => {

  return <><TableContainer
    component={Paper}
    sx={{ mt: 1, maxHeight: 600, border: 1, borderColor: 'divider' }}
  >
    <Table
      stickyHeader
      size="small"
      aria-label="Excel spreadsheet data"
      sx={{
        width: 'max-content',
        minWidth: '100%',
        '& th, & td': { whiteSpace: 'nowrap' },
      }}
    >
      <TableHead>
        <TableRow>
          <TableCell aria-label="Delete row" sx={{ width: 56 }} />

          {headers.map((header, index) => (
            <TableCell key={`${header}-${index}`}>{header}</TableCell>
          ))}

          <TableCell aria-label="Fill" sx={{ width: 56 }} />
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row, rowIndex) => (
          <TableRow key={rowIndex} hover>
            <TableCell sx={{ width: 56 }}>
              <IconButton
                size="small"
                aria-label={`Delete row ${rowIndex + 1}`}
                disabled={isBusy}
                onClick={() =>
                  setRows((currentRows) =>
                    currentRows.filter((_, index) => index !== rowIndex),
                  )
                }
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </TableCell>
            {row.map((cell, cellIndex) => {
              const href = getLinkHref(cell)
              return (
                <TableCell key={cellIndex}>
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {cell}
                    </a>
                  ) : (
                    cell
                  )}
                </TableCell>
              )
            })}
            <TableCell sx={{ width: 56 }}>
              <IconButton
                size="small"
                aria-label={
                  loadingRowIndex === rowIndex
                    ? `Filling row ${rowIndex + 1}`
                    : `Fill row ${rowIndex + 1}`
                }
                disabled={isBusy}
                onClick={() => onAskAI(rowIndex)}
              >
                {loadingRowIndex === rowIndex ? (
                  <CircularProgress size={18} />
                ) : (
                  <AutoAwesomeIcon fontSize="small" />
                )}
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer></>

}