'use client';

import { useState, useCallback } from 'react';
import { useExportExcel } from '@/app/hooks/use-export-excel';
import { EXPORT_FIELD_GROUPS, DEFAULT_EXPORT_FIELDS } from '../constants/export.config';

interface UseProductExportProps {
  status: string;
  debouncedSearch: string;
}

export function useProductExport({ status, debouncedSearch }: UseProductExportProps) {
  const { exportExcel, isExporting } = useExportExcel();
  const [isOpenExportDialog, setIsOpenExportDialog] = useState(false);

  const [selectedFields, setSelectedFields] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('admin:export:product:fields');
      return saved ? JSON.parse(saved) : DEFAULT_EXPORT_FIELDS;
    }
    return DEFAULT_EXPORT_FIELDS;
  });

  const updateFields = useCallback((fields: string[]) => {
    setSelectedFields(fields);
    if (typeof window !== 'undefined') {
      localStorage.setItem('admin:export:product:fields', JSON.stringify(fields));
    }
  }, []);

  const handleToggleField = useCallback((key: string) => {
    setSelectedFields((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      if (typeof window !== 'undefined') {
        localStorage.setItem('admin:export:product:fields', JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    const allKeys = EXPORT_FIELD_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
    updateFields(allKeys);
  }, [updateFields]);

  const handleSelectDefault = useCallback(() => {
    updateFields(DEFAULT_EXPORT_FIELDS);
  }, [updateFields]);

  const handleClearAll = useCallback(() => {
    updateFields(['name']);
  }, [updateFields]);

  const doExport = useCallback(
    (fieldsToExport: string[]) => {
      exportExcel(
        '/products/export',
        {
          status: status === 'ALL' ? undefined : status,
          q: debouncedSearch || undefined,
          fields: fieldsToExport,
        },
        'product.xlsx',
      );
    },
    [exportExcel, status, debouncedSearch],
  );

  const handleQuickExport = useCallback(() => {
    if (selectedFields && selectedFields.length > 0) {
      doExport(selectedFields);
    } else {
      setIsOpenExportDialog(true);
    }
  }, [selectedFields, doExport]);

  return {
    isExporting,
    isOpenExportDialog,
    setIsOpenExportDialog,
    selectedFields,
    handleToggleField,
    handleSelectAll,
    handleSelectDefault,
    handleClearAll,
    handleQuickExport,
    doExport,
  };
}
