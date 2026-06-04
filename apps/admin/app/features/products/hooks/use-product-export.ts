'use client';

import { useState, useCallback } from 'react';
import { useExportExcel } from '@/app/hooks/use-export-excel';
import { EXPORT_FIELD_GROUPS, DEFAULT_EXPORT_FIELDS } from '../constants/export.config';

const PRODUCT_EXPORT_FIELDS_STORAGE_KEY = 'admin:export:product:fields';

interface UseProductExportProps {
  status: string;
  debouncedSearch: string;
}

function readSavedExportFields() {
  if (typeof window === 'undefined') return null;

  try {
    const saved = localStorage.getItem(PRODUCT_EXPORT_FIELDS_STORAGE_KEY);
    if (!saved) return null;

    const fields = JSON.parse(saved);
    if (!Array.isArray(fields) || !fields.every((field) => typeof field === 'string')) {
      return null;
    }

    if (fields.includes('category_name') && !fields.includes('category_path')) {
      return fields.map((field) => (field === 'category_name' ? 'category_path' : field));
    }

    return fields;
  } catch {
    localStorage.removeItem(PRODUCT_EXPORT_FIELDS_STORAGE_KEY);
    return null;
  }
}

export function useProductExport({ status, debouncedSearch }: UseProductExportProps) {
  const { exportExcel, isExporting } = useExportExcel();
  const [isOpenExportDialog, setIsOpenExportDialog] = useState(false);
  const [hasSavedFieldSelection, setHasSavedFieldSelection] = useState(
    () => readSavedExportFields() !== null,
  );

  const [selectedFields, setSelectedFields] = useState<string[]>(() => {
    return readSavedExportFields() ?? DEFAULT_EXPORT_FIELDS;
  });

  const updateFields = useCallback((fields: string[]) => {
    setSelectedFields(fields);
    setHasSavedFieldSelection(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(PRODUCT_EXPORT_FIELDS_STORAGE_KEY, JSON.stringify(fields));
    }
  }, []);

  const handleToggleField = useCallback((key: string) => {
    setSelectedFields((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      setHasSavedFieldSelection(true);
      if (typeof window !== 'undefined') {
        localStorage.setItem(PRODUCT_EXPORT_FIELDS_STORAGE_KEY, JSON.stringify(next));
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
      updateFields(fieldsToExport);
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
    [exportExcel, status, debouncedSearch, updateFields],
  );

  const handleQuickExport = useCallback(() => {
    if (hasSavedFieldSelection && selectedFields.length > 0) {
      doExport(selectedFields);
    } else {
      setIsOpenExportDialog(true);
    }
  }, [hasSavedFieldSelection, selectedFields, doExport]);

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
