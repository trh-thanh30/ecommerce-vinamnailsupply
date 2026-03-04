'use client';

import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Plus, X } from 'lucide-react';
import { useEffect } from 'react';
import { ArrayPath, Control, FieldValues, useFieldArray, UseFormRegister } from 'react-hook-form';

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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      append({ value: '' } as any);
    }
  }, [fields.length, append]);

  return (
    <div className="space-y-3">
      {fields.map((field, index) => (
        <div
          key={field.id}
          className="flex items-center gap-2 group animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <Input
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {...register(`${name}.${index}.value` as any)}
            placeholder="Enter tag..."
            className="flex-1 h-10"
            disabled={readOnly}
          />
          {!readOnly && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="h-10 w-10 shrink-0 border-dashed hover:border-primary hover:text-primary transition-all"
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                onClick={() => append({ value: '' } as any)}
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
