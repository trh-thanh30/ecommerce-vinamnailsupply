import type ExcelJS from 'exceljs';

/**
 * Định nghĩa cấu hình của một cột trong file Excel xuất ra.
 *
 * @template T - Kiểu dữ liệu của từng row data
 */
export interface ExcelColumn<T = Record<string, unknown>> {
  /** Tiêu đề cột hiển thị trong header row */
  header: string;

  /** Key tương ứng trong data object (dùng khi không có valueFormatter) */
  key: string;

  /** Độ rộng cột tính theo số ký tự. Default: 20 */
  width?: number;

  /** Style riêng cho toàn bộ cells trong cột (bao gồm header) */
  style?: Partial<ExcelJS.Style>;

  /**
   * Hàm transform value trước khi ghi vào cell.
   * Nếu định nghĩa thì ưu tiên hơn `key`.
   */
  valueFormatter?: (
    row: T,
    index: number,
  ) => string | number | boolean | Date | null | undefined;

  /**
   * Excel number format string.
   * Ví dụ: 'DD/MM/YYYY HH:MM:SS', '#,##0', '#,##0.00', '@' (text)
   */
  numFmt?: string;

  /** Căn chỉnh nội dung cell — chấp nhận partial để không cần khai báo đủ tất cả fields */
  alignment?: Partial<ExcelJS.Alignment>;
}
