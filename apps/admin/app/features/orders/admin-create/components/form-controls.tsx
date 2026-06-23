import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { NumericInput } from '@repo/ui/numeric-input';
import { Loader2, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';

export function SearchBox({
  label,
  value,
  placeholder,
  loading,
  disabled,
  className,
  onChange,
  onFocus,
  onBlur,
}: {
  label: string;
  value: string;
  placeholder: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="relative mt-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className={`pl-9 pr-9 ${className}`}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={onFocus}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
        />
        {loading ? (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>
    </div>
  );
}

export function SuggestionMenu({ children }: { children: ReactNode }) {
  return (
    <div className="absolute left-0 right-0 z-50  max-h-72 overflow-auto rounded-md border bg-background shadow-lg">
      {children}
    </div>
  );
}

export function Field({
  label,
  value,
  error,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  error?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input
        className="mt-1"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      <ErrorText message={error} />
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <NumericInput
        className="mt-1 text-left"
        min={0}
        step="0.01"
        allowDecimals
        useGrouping={false}
        emptyValue={0}
        value={value}
        onValueChange={(nextValue) => onChange(nextValue as number)}
      />
    </div>
  );
}

export function SummaryLine({
  label,
  value,
  strong,
}: {
  label: string;
  value?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={strong ? 'font-semibold' : 'font-medium'}>{value || '-'}</span>
    </div>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}

export function ClearButton({ onClick, title }: { onClick: () => void; title: string }) {
  return (
    <Button type="button" variant="ghost" size="icon" title={title} onClick={onClick}>
      <X className="h-4 w-4" />
    </Button>
  );
}
