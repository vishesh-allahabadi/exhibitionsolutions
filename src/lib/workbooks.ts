import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const MAX_IMPORT_ROWS = 5000;

export async function readImportRows(file: File) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('Import file must be 10 MB or smaller');

  const workbook = new ExcelJS.Workbook();
  const buffer = Buffer.from(await file.arrayBuffer());
  if (file.name.toLowerCase().endsWith('.csv')) {
    await workbook.csv.read(Readable.from(buffer));
  } else if (/\.xlsx$/i.test(file.name)) {
    await workbook.xlsx.read(Readable.from(buffer));
  } else {
    throw new Error('Upload an .xlsx or .csv file');
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  if (sheet.rowCount > MAX_IMPORT_ROWS + 1) {
    throw new Error(`Import files are limited to ${MAX_IMPORT_ROWS} data rows`);
  }

  const headers = sheet.getRow(1).values as ExcelJS.CellValue[];
  const rows: Record<string, unknown>[] = [];
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const record: Record<string, unknown> = {};
    for (let column = 1; column < headers.length; column += 1) {
      const header = String(headers[column] || '').trim();
      if (header) record[header] = row.getCell(column).text.trim();
    }
    if (Object.values(record).some(Boolean)) rows.push(record);
  }
  return rows;
}

export async function workbookBuffer(workbook: ExcelJS.Workbook) {
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
