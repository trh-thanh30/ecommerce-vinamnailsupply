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
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { CheckSquare, ChevronDown } from 'lucide-react';
import { EXPORT_FIELD_GROUPS } from '../constants/export.config';

interface ProductExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFields: string[];
  onToggleField: (key: string) => void;
  onSelectAll: () => void;
  onSelectDefault: () => void;
  onClearAll: () => void;
  onExport: () => void;
  isExporting?: boolean;
}

export function ProductExportDialog({
  open,
  onOpenChange,
  selectedFields,
  onToggleField,
  onSelectAll,
  onSelectDefault,
  onClearAll,
  onExport,
  isExporting = false,
}: ProductExportDialogProps) {
  const [isOpenSelection, setIsOpenSelection] = useState(false);

  const handleExecuteExport = () => {
    onExport();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-hidden rounded-none border-0 px-4 pb-6 pt-5 flex flex-col sm:h-auto sm:max-h-[85vh] sm:w-full sm:max-w-3xl sm:rounded-lg sm:border sm:p-6">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-xl font-bold">Export Product Columns Options</DialogTitle>
          <DialogDescription>
            Select columns you want to include in your Excel export file. We will dynamically
            optimize the report based on your choice.
          </DialogDescription>
        </DialogHeader>

        {/* Quick options toolbar */}
        <div className="flex flex-wrap items-center justify-end gap-2 py-2 border-b border-muted shrink-0">
          <Popover open={isOpenSelection} onOpenChange={setIsOpenSelection}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs font-medium">
                <CheckSquare className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                Select options ({selectedFields.length})
                <ChevronDown className="ml-1.5 h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-48 p-2 flex flex-col gap-1 z-50 bg-popover border rounded-md shadow-md"
            >
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start h-9 px-3 text-sm font-normal cursor-pointer"
                onClick={() => {
                  onSelectAll();
                  setIsOpenSelection(false);
                }}
              >
                Select all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start h-9 px-3 text-sm font-normal cursor-pointer"
                onClick={() => {
                  onSelectDefault();
                  setIsOpenSelection(false);
                }}
              >
                Recommended Defaults
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start h-9 px-3 text-sm font-normal cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => {
                  onClearAll();
                  setIsOpenSelection(false);
                }}
              >
                Reset Selection
              </Button>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <div className="grid gap-6 md:grid-cols-2">
            {EXPORT_FIELD_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="space-y-3 rounded-lg border bg-surface-subtle p-4"
                >
                  <h4 className="text-sm font-semibold text-primary/95 flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    {group.title}
                  </h4>
                  <div className="grid gap-2 border-t border-border/70 pt-3">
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
                            onCheckedChange={() => onToggleField(field.key)}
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
              );
            })}
          </div>
        </div>

        <DialogFooter className="mt-4 border-t border-muted pt-4 shrink-0 gap-2">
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
