'use client';

import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Plus, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  ArrayPath,
  Control,
  FieldArray,
  FieldValues,
  Path,
  useFieldArray,
  UseFormRegister,
} from 'react-hook-form';

interface DynamicTagInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends ArrayPath<TFieldValues> = ArrayPath<TFieldValues>,
> {
  control: Control<TFieldValues>;
  register: UseFormRegister<TFieldValues>;
  name: TName;
  readOnly?: boolean;
}

export function DynamicTagInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends ArrayPath<TFieldValues> = ArrayPath<TFieldValues>,
>({ control, register, name, readOnly = false }: DynamicTagInputProps<TFieldValues, TName>) {
  const { fields, append, remove } = useFieldArray<TFieldValues, TName>({
    control,
    name,
  });

  // Ensure there's at least one field on mount
  useEffect(() => {
    if (fields.length === 0) {
      append({ value: '' } as FieldArray<TFieldValues, TName>);
    }
  }, [fields.length, append]);

  return (
    <div className="space-y-3">
      {fields.map((field, index) => (
        <div
          key={field.id}
          className="group flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200 sm:flex-row sm:items-center"
        >
          <Input
            {...register(`${name}.${index}.value` as Path<TFieldValues>)}
            placeholder="Enter tag..."
            className="h-10 flex-1"
            disabled={readOnly}
          />
          {!readOnly && (
            <div className="flex items-center gap-1 self-end sm:self-auto">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="h-10 w-10 shrink-0 border-dashed hover:border-primary hover:text-primary transition-all"
                onClick={() => append({ value: '' } as FieldArray<TFieldValues, TName>)}
                title="Add another tag"
              >
                <Plus className="h-4 w-4" />
              </Button>
              {fields.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  onClick={() => remove(index)}
                  title="Remove tag"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
