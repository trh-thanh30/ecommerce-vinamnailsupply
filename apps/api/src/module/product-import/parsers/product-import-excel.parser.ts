import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { ProductImportRawRow } from '../types/product-import.types';

@Injectable()
export class ProductImportExcelParser {
  async parse(buffer: Buffer): Promise<{
    headers: string[];
    rows: ProductImportRawRow[];
  }> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return { headers: [], rows: [] };
    }

    const headers = this.readHeaders(worksheet);
    const rows: ProductImportRawRow[] = [];

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const values: Record<string, string> = {};
      let hasValue = false;

      headers.forEach((header, index) => {
        const value = this.cellToString(row.getCell(index + 1).value);
        if (value) hasValue = true;
        values[header] = value;
      });

      if (hasValue) {
        rows.push({ row_number: rowNumber, values });
      }
    }

    return { headers, rows };
  }

  private readHeaders(worksheet: ExcelJS.Worksheet) {
    const row = worksheet.getRow(1);
    const headers: string[] = [];

    for (let col = 1; col <= worksheet.columnCount; col += 1) {
      const fallback = `column_${col}`;
      const header = this.cellToString(row.getCell(col).value) || fallback;
      headers.push(this.normalizeHeader(header));
    }

    return headers;
  }

  private normalizeHeader(value: string) {
    return value.trim().replace(/\s+/g, '_').toLowerCase();
  }

  private cellToString(value: ExcelJS.CellValue) {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'object') {
      if ('text' in value && value.text) return String(value.text).trim();
      if ('richText' in value && Array.isArray(value.richText)) {
        return value.richText
          .map((part) => part.text)
          .join('')
          .trim();
      }
      if ('result' in value) return String(value.result ?? '').trim();
      if ('hyperlink' in value && value.hyperlink)
        return String(value.hyperlink).trim();
      return String(JSON.stringify(value)).trim();
    }
    return String(value).trim();
  }
}
