import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';

export function ManualOrderField({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  error,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  type?: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input
        className="mt-1"
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange?.(event.target.value)}
      />
      <ManualOrderErrorText message={error} />
    </div>
  );
}

export function ManualOrderNumberField({
  label,
  value,
  onChange,
  disabled,
  error,
  placeholder,
}: {
  label: string;
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input
        className="mt-1 text-left"
        type="number"
        min={0}
        step="0.01"
        value={Number.isFinite(value) ? value : 0}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange?.(Number(event.target.value || 0))}
      />
      <ManualOrderErrorText message={error} />
    </div>
  );
}

export function ManualOrderErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}

export function ManualOrderSummaryLine({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/20 px-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? 'font-semibold' : 'font-medium'}>{value}</span>
    </div>
  );
}
