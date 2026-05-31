'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { EXPORT_FIELD_GROUPS, DEFAULT_EXPORT_FIELDS } from '../constants/export.config';

interface ProductExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (selectedFields: string[]) => void;
  isExporting?: boolean;
}

export function ProductExportDialog({
  open,
  onOpenChange,
  onExport,
  isExporting = false,
}: ProductExportDialogProps) {
  const [selectedFields, setSelectedFields] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('admin:export:product:fields');
      return saved ? JSON.parse(saved) : DEFAULT_EXPORT_FIELDS;
    }
    return DEFAULT_EXPORT_FIELDS;
  });

  const handleToggleField = (key: string) => {
    setSelectedFields((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      localStorage.setItem('admin:export:product:fields', JSON.stringify(next));
      return next;
    });
  };

  const handleSelectAllFields = () => {
    const allKeys = EXPORT_FIELD_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
    setSelectedFields(allKeys);
    localStorage.setItem('admin:export:product:fields', JSON.stringify(allKeys));
  };

  const handleSelectDefaultFields = () => {
    setSelectedFields(DEFAULT_EXPORT_FIELDS);
    localStorage.setItem('admin:export:product:fields', JSON.stringify(DEFAULT_EXPORT_FIELDS));
  };

  const handleClearAllFields = () => {
    setSelectedFields(['name']);
    localStorage.setItem('admin:export:product:fields', JSON.stringify(['name']));
  };

  const handleExecuteExport = () => {
    onExport(selectedFields);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Export Product Columns Options</DialogTitle>
          <DialogDescription>
            Select columns you want to include in your Excel export file. We will dynamically
            optimize the report based on your choice.
          </DialogDescription>
        </DialogHeader>

        {/* Quick options toolbar */}
        <div className="flex flex-wrap items-center gap-2 py-2 border-b border-muted">
          <Button variant="outline" size="sm" onClick={handleSelectAllFields} type="button">
            Select All
          </Button>
          <Button variant="outline" size="sm" onClick={handleSelectDefaultFields} type="button">
            Recommended Defaults
          </Button>
          <Button variant="outline" size="sm" onClick={handleClearAllFields} type="button">
            Reset Selection
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <div className="grid gap-6 md:grid-cols-2">
            {EXPORT_FIELD_GROUPS.map((group) => (
              <div key={group.title} className="space-y-3 rounded-lg border bg-muted/20 p-4">
                <h4 className="text-sm font-semibold text-primary/95">{group.title}</h4>
                <div className="grid gap-2">
                  {group.fields.map((field) => {
                    const isChecked = selectedFields.includes(field.key);
                    return (
                      <div
                        key={field.key}
                        className="flex items-center space-x-3 rounded-md p-1 hover:bg-muted/40 transition-colors"
                      >
                        <Checkbox
                          id={`export-field-${field.key}`}
                          checked={isChecked}
                          onCheckedChange={() => handleToggleField(field.key)}
                        />
                        <label
                          htmlFor={`export-field-${field.key}`}
                          className="text-sm font-medium leading-none cursor-pointer flex-1 select-none"
                        >
                          {field.label}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="mt-4 border-t border-muted pt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)} type="button">
            Cancel
          </Button>
          <Button
            onClick={handleExecuteExport}
            disabled={selectedFields.length === 0 || isExporting}
            type="button"
          >
            {isExporting ? 'Exporting...' : 'Export Excel Now'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
