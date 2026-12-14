import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

type CellTextPart = {
    text: string
    href?: string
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

function getCellTextParts(value: string): CellTextPart[] {
    const parts: CellTextPart[] = []
    const urlPattern = /(?:https?:\/\/|www\.)[^\s]+/gi
    let cursor = 0
    let match = urlPattern.exec(value)

    while (match) {
        const matchedUrl = match[0]
        const trailingPunctuation = matchedUrl.match(/[.,;:!?)}\]]+$/)?.[0] ?? ''
        const candidate = matchedUrl.slice(0, matchedUrl.length - trailingPunctuation.length)
        const href = getLinkHref(candidate)

        if (href) {
            parts.push({ text: value.slice(cursor, match.index) })
            parts.push({ text: 'link', href })
            if (trailingPunctuation) parts.push({ text: trailingPunctuation })
            cursor = match.index + matchedUrl.length
        }

        match = urlPattern.exec(value)
    }

    parts.push({ text: value.slice(cursor) })
    if (!parts.some((part) => part.href)) {
        const href = getLinkHref(value)
        if (href) return [{ text: 'link', href }]
    }

    return parts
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
        sx={{ mt: 1, maxHeight: 1000, border: 1, borderColor: 'divider' }}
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
                            return (
                                <TableCell key={cellIndex}>
                                    {getCellTextParts(cell).map((part, partIndex) =>
                                        part.href ? (
                                            <Link
                                                key={partIndex}
                                                href={part.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                aria-label={`Open source link: ${part.href}`}
                                                title={part.href}
                                            >
                                                {part.text}
                                            </Link>
                                        ) : (
                                            <span key={partIndex}>{part.text}</span>
                                        ),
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