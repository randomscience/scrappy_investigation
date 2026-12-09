import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';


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

export const TableDisplay = ({
    headers,
    rows,
    setRows,
    onAskAI,
    isBusyIndices,
}: {
    headers: string[]
    rows: string[][]
    setRows: (value: React.SetStateAction<string[][]>) => void
    onAskAI: (rowIndex: number) => void
    isBusyIndices: number[]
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
                                disabled={isBusyIndices.length != 0}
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
                                    isBusyIndices.includes(rowIndex)
                                        ? `Filling row ${rowIndex + 1}`
                                        : `Fill row ${rowIndex + 1}`
                                }
                                disabled={
                                    isBusyIndices.includes(rowIndex)
                                }
                                onClick={() => onAskAI(rowIndex)}
                            >
                                {
                                    isBusyIndices.includes(rowIndex) ? (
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