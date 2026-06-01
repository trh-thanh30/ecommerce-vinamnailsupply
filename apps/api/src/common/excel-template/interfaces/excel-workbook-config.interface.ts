import type ExcelJS from 'exceljs';

/**
 * Cấu hình tổng thể cho một workbook Excel khi xuất.
 */
export interface ExcelWorkbookConfig {
  /** Tên của worksheet (tab). Default: 'Sheet1' */
  sheetName?: string;

  /** Tên file khi download (chỉ dùng để gợi ý, không set vào buffer). Default: 'export.xlsx' */
  fileName?: string;

  /** Override style cho header row. Nếu không set thì dùng DEFAULT_HEADER_STYLE */
  headerStyle?: Partial<ExcelJS.Style>;

  /** Style cho các data row thường (row chẵn nếu striped). Default: DEFAULT_ROW_STYLE */
  rowStyle?: Partial<ExcelJS.Style>;

  /** Style cho các data row xen kẽ (row lẻ khi striped). Default: DEFAULT_ALT_ROW_STYLE */
  altRowStyle?: Partial<ExcelJS.Style>;

  /** Freeze dòng header (row 1). Default: true */
  freezeHeader?: boolean;

  /** Bật auto filter trên header row. Default: true */
  autoFilter?: boolean;

  /** Bật chế độ tô màu xen kẽ row (striped). Default: true */
  enableStriped?: boolean;

  /** Chiều cao của header row tính bằng pt. Default: 30 */
  headerRowHeight?: number;

  /** Chiều cao của data rows tính bằng pt. Default: 20 */
  dataRowHeight?: number;

  /** Metadata tác giả ghi vào properties của workbook */
  creator?: string;

  /** Tên công ty ghi vào properties của workbook */
  company?: string;
}
