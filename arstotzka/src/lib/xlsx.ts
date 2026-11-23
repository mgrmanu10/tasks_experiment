import writeXlsxFile from 'write-excel-file/node'
import {
  appendMarkupInsideElement,
  findElement,
  getCellAddress,
  getOrderOfSiblings,
  getSelfClosingTagMarkup,
  insertElementMarkupAccordingToOrderOfSiblings,
  replaceElement,
  sanitizeTextContent
} from 'write-excel-file/utility'

/** A cell as the .xlsx stores it, with its type; null is an empty cell. */
export type XlsxValue = string | number | boolean | null

/**
 * Filters on the header row of the only sheet, over the whole table of `columnCount`
 * columns and `rowCount` rows, the header row among them: the `<autoFilter/>` of the
 * sheet and the hidden name Excel keeps the filtered range in. write-excel-file has no
 * filters of its own.
 */
function headerFilters(sheet: string, columnCount: number, rowCount: number) {
  const ref = `${getCellAddress(0, 0)}:${getCellAddress(rowCount - 1, columnCount - 1)}`
  const absolute = ref.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')
  return {
    files: {
      transform: {
        'xl/worksheets/sheet{id}.xml': {
          transform: (xml: string) => insertElementMarkupAccordingToOrderOfSiblings(
            xml,
            getSelfClosingTagMarkup('autoFilter', { ref }),
            getOrderOfSiblings('xl/worksheets/sheet{id}.xml', 'worksheet') ?? [],
            'worksheet'
          )
        },
        'xl/workbook.xml': {
          // write-excel-file may already write an empty <definedNames/>, and a second one
          // makes Excel take the file for damaged: the name goes into it when there is one.
          transform: (xml: string) => {
            const name = '<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">' +
              sanitizeTextContent(`'${sheet.replace(/'/g, "''")}'!${absolute}`) + '</definedName>'
            const names = findElement(xml, 'definedNames')
            if (!names) {
              const order = getOrderOfSiblings('xl/workbook.xml', 'workbook') ?? []
              return insertElementMarkupAccordingToOrderOfSiblings(xml, `<definedNames>${name}</definedNames>`, order, 'workbook')
            }
            return names.selfClosingTag
              ? replaceElement(xml, names, `<definedNames>${name}</definedNames>`)
              : appendMarkupInsideElement(xml, names, name)
          }
        }
      }
    }
  }
}

/**
 * A one-sheet .xlsx of a table, to look at in Excel: the header row, then the rows,
 * each cell with its type. The header row stays in view when scrolling and carries
 * filters, to sort and filter the rows.
 */
export async function createXlsx(sheet: string, headers: string[], rows: XlsxValue[][]): Promise<Buffer> {
  return writeXlsxFile(
    [headers, ...rows],
    { sheet, stickyRowsCount: 1 },
    { features: [headerFilters(sheet, headers.length, rows.length + 1)] }
  ).toBuffer()
}
