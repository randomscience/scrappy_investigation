
export async function loadFile(file: File) {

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
    return { columnHeaders, sheetRows };

}

export async function downloadFile(fileName: string | undefined, headers: string[], rows: string[][]) {
    // TODO add generation time and tool used to generate missing content
    const XLSX = await import('xlsx')
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows])
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Table')
    const outputName = fileName?.replace(/\.[^.]+$/, '') || 'table'
    XLSX.writeFile(workbook, `${outputName}.xlsx`)
}