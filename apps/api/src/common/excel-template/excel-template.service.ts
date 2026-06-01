import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { Response } from 'express';
import { ExcelColumn } from './interfaces/excel-column.interface';
import { ExcelWorkbookConfig } from './interfaces/excel-workbook-config.interface';
import {
  DEFAULT_ALT_ROW_STYLE,
  DEFAULT_HEADER_STYLE,
  DEFAULT_ROW_STYLE,
} from './presets/default-styles';

@Injectable()
export class ExcelTemplateService {
  /**
   * Build một workbook Excel từ data + column config + style config.
   *
   * @param data    - Mảng các object data cần export
   * @param columns - Cấu hình các cột (header, key, width, formatter...)
   * @param config  - Cấu hình workbook (style, freeze, autoFilter...)
   * @returns Buffer chứa nội dung file .xlsx
   */
  async buildWorkbook<T extends object>(
    data: T[],
    columns: ExcelColumn<T>[],
    config?: ExcelWorkbookConfig,
  ): Promise<Buffer> {
    const {
      sheetName = 'Sheet1',
      freezeHeader = true,
      autoFilter = true,
      enableStriped = true,
      headerRowHeight = 30,
      dataRowHeight = 20,
      creator = 'System Export',
      company = '',
      headerStyle = DEFAULT_HEADER_STYLE,
      rowStyle = DEFAULT_ROW_STYLE,
      altRowStyle = DEFAULT_ALT_ROW_STYLE,
    } = config ?? {};

    const workbook = new ExcelJS.Workbook();
    workbook.creator = creator;
    workbook.company = company;
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet(sheetName, {
      views: freezeHeader
        ? [{ state: 'frozen', xSplit: 0, ySplit: 1 }]
        : undefined,
    });

    // ── Định nghĩa columns ────────────────────────────────────────────
    worksheet.columns = columns.map((col) => ({
      header: col.header,
      key: col.key,
      width: col.width ?? 20,
      style: col.style,
      numFmt: col.numFmt,
    }));

    // ── Style header row ──────────────────────────────────────────────
    const headerRow = worksheet.getRow(1);
    headerRow.height = headerRowHeight;
    headerRow.eachCell((cell) => {
      this.applyStyle(cell, headerStyle);
    });
    headerRow.commit();

    // ── Auto filter ───────────────────────────────────────────────────
    if (autoFilter && columns.length > 0) {
      const lastColLetter = this.getColLetter(columns.length);
      worksheet.autoFilter = `A1:${lastColLetter}1`;
    }

    // ── Add data rows ─────────────────────────────────────────────────
    data.forEach((item, index) => {
      const rowValues: Record<string, unknown> = {};

      columns.forEach((col) => {
        if (col.valueFormatter) {
          rowValues[col.key] = col.valueFormatter(item, index);
        } else {
          rowValues[col.key] = item[col.key];
        }
      });

      const row = worksheet.addRow(rowValues);
      row.height = dataRowHeight;

      // Chọn style thường hoặc xen kẽ
      const baseStyle =
        enableStriped && index % 2 === 1 ? altRowStyle : rowStyle;

      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        // Merge base row style + column-specific style
        const colDef = columns[colNumber - 1];
        const mergedStyle: Partial<ExcelJS.Style> = { ...baseStyle };

        if (colDef?.alignment) {
          mergedStyle.alignment = {
            ...(baseStyle.alignment ?? {}),
            ...colDef.alignment,
          };
        }
        if (colDef?.numFmt) {
          mergedStyle.numFmt = colDef.numFmt;
        }

        this.applyStyle(cell, mergedStyle);
      });

      row.commit();
    });

    // ── Return buffer ─────────────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /**
   * Set HTTP response headers để browser nhận đây là file Excel download.
   *
   * @param res      - Express Response object (dùng với @Res())
   * @param fileName - Tên file download (e.g. 'products-2024.xlsx')
   */
  setExcelResponseHeaders(res: Response, fileName: string): void {
    const encodedName = encodeURIComponent(fileName);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`,
    );
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  // ── Private helpers ───────────────────────────────────────────────────

  private applyStyle(cell: ExcelJS.Cell, style: Partial<ExcelJS.Style>): void {
    if (style.font) cell.font = { ...cell.font, ...style.font };
    if (style.fill) cell.fill = style.fill;
    if (style.alignment)
      cell.alignment = { ...cell.alignment, ...style.alignment };
    if (style.border) cell.border = { ...cell.border, ...style.border };
    if (style.numFmt) cell.numFmt = style.numFmt;
  }

  /**
   * Convert column index (1-based) sang Excel column letter (A, B, ..., Z, AA, AB...).
   */
  private getColLetter(colIndex: number): string {
    let result = '';
    let n = colIndex;
    while (n > 0) {
      const remainder = (n - 1) % 26;
      result = String.fromCharCode(65 + remainder) + result;
      n = Math.floor((n - 1) / 26);
    }
    return result;
  }
}
