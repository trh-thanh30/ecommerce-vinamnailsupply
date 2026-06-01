'use client';

import { http, useToast } from '@repo/shared';
import { useState } from 'react';

/**
 * Hook tải file Excel từ một API endpoint và kích hoạt download trong browser.
 * Endpoint phải trả về binary (arraybuffer) với Content-Disposition header.
 */
export function useExportExcel() {
  const [isExporting, setIsExporting] = useState(false);
  const toast = useToast();

  const exportExcel = async (
    url: string,
    params?: Record<string, unknown>,
    fallbackFileName = 'export.xlsx',
  ) => {
    setIsExporting(true);
    const toastId = toast.loading('Đang chuẩn bị và tải xuống file Excel...');
    try {
      // Filter undefined values from params and handle arrays/other types
      const cleanParams: Record<string, string> = {};
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== null && value !== '') {
            if (Array.isArray(value)) {
              cleanParams[key] = value.join(',');
            } else {
              cleanParams[key] = String(value);
            }
          }
        }
      }

      const response = await http.get<ArrayBuffer>(url, {
        params: Object.keys(cleanParams).length ? cleanParams : undefined,
        responseType: 'arraybuffer',
      });

      // Extract filename from Content-Disposition header, fall back to provided name
      const contentDisposition =
        response.headers['content-disposition'] ?? response.headers['Content-Disposition'] ?? '';
      const match = /filename[^;=\n]*=(?:(['"])([^'"]*)\1|([^;\n]*))/i.exec(contentDisposition);
      const fileName = match?.[2] ?? match?.[3]?.trim() ?? fallbackFileName;

      // Trigger browser download
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

      toast.success('Xuất file Excel thành công!', { id: toastId });
    } catch (error) {
      toast.error('Có lỗi xảy ra khi xuất file Excel!', { id: toastId });
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportExcel, isExporting };
}
