import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { cn } from '@repo/ui/lib/utils';
import { NumericInput } from '@repo/ui/numeric-input';
import { Textarea } from '@repo/ui/textarea';

export function TextInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function NumberField({
  label,
  value,
  allowDecimals = true,
  disabled,
  suffix,
  error,
  onChange,
}: {
  label: string;
  value?: number;
  allowDecimals?: boolean;
  disabled?: boolean;
  suffix?: string;
  error?: string;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <div className="space-y-2">
      <Label data-invalid={!!error || undefined}>{label}</Label>
      <NumericInput
        value={value}
        disabled={disabled}
        allowDecimals={allowDecimals}
        useGrouping={false}
        suffix={suffix}
        aria-invalid={!!error || undefined}
        onValueChange={onChange}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm',
        className,
      )}
    >
      <span>{label}</span>
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(Boolean(value))} />
    </label>
  );
}

export function TextareaField({
  label,
  value,
  rows,
  placeholder,
  className,
  onChange,
}: {
  label: string;
  value: string;
  rows: number;
  placeholder?: string;
  className?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label>{label}</Label>
      <Textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
