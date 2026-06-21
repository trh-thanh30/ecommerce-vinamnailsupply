'use client';

import { formatNumeric, parseNumeric } from '@repo/shared';
import * as React from 'react';
import { cn } from './lib/utils';

export interface NumericInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value'
> {
  value?: number;
  onValueChange?: (value: number | undefined) => void;
  /** Value emitted for an empty field. The display remains empty. */
  emptyValue?: number;
  prefix?: string;
  suffix?: string;
  useGrouping?: boolean;
  /**
   * When true, allows decimal values like 14.49 or 1.23.
   * Uses `.` as decimal separator. Thousand separators (also `.`) are auto-added to the integer part.
   * Examples: 14.49 → "14.49", 1000.5 → "1.000.5", 1000000 → "1.000.000"
   */
  allowDecimals?: boolean;
}

/**
 * Format a raw numeric string (e.g. "1000" or "14.49") for display.
 * Integer part gets dot thousand-separators; decimal part is kept as-is after a `.`.
 */
function formatDecimalDisplay(intRaw: string, decRaw: string | null): string {
  const formattedInt = intRaw ? intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  return decRaw !== null ? `${formattedInt}.${decRaw}` : formattedInt;
}

/**
 * Normalize a decimal input without thousand grouping.
 * Converts either decimal separator to `.` for display and JS number parsing.
 */
function normalizeUngroupedDecimalInput(rawValue: string): {
  displayValue: string;
  numericValue: number;
} {
  const cleaned = rawValue.replace(/[^\d.,]/g, '');
  const firstSeparator = cleaned.search(/[.,]/);
  const normalizeInteger = (integer: string) => integer.replace(/^0+(?=\d)/, '');
  const displayValue =
    firstSeparator === -1
      ? normalizeInteger(cleaned)
      : `${normalizeInteger(cleaned.slice(0, firstSeparator))}.${cleaned
          .slice(firstSeparator + 1)
          .replace(/[.,]/g, '')}`;

  return {
    displayValue,
    numericValue: displayValue === '.' ? 0 : parseFloat(displayValue) || 0,
  };
}

const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  (
    {
      className,
      value,
      onValueChange,
      emptyValue,
      prefix,
      suffix,
      useGrouping = true,
      allowDecimals = false,
      ...props
    },
    ref,
  ) => {
    /** Whether the user has intentionally entered a decimal point. */
    const decimalIntentRef = React.useRef(false);

    /**
     * The last value emitted while typing. Controlled parents commonly echo this
     * value straight back. Skipping that echo preserves transient input such as
     * an empty field or `1.` until the user finishes the decimal.
     */
    const lastEmittedValueRef = React.useRef<number | undefined>(undefined);
    const hasPendingEmittedValueRef = React.useRef(false);

    /** Compute the initial display string from a JS number. */
    const initialDisplay = React.useMemo(() => {
      if (value === undefined || value === null || isNaN(value)) return '';
      if (allowDecimals && !Number.isInteger(value)) {
        const str = value.toString();
        if (!useGrouping) return str;
        const dotIdx = str.indexOf('.');
        const intRaw = str.slice(0, dotIdx);
        const decRaw = str.slice(dotIdx + 1);
        return formatDecimalDisplay(intRaw, decRaw);
      }
      return useGrouping ? formatNumeric(Math.round(value), false) : value.toString();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const [displayValue, setDisplayValue] = React.useState<string>(initialDisplay);

    // Sync display when external value changes (form reset, programmatic update).
    React.useEffect(() => {
      if (hasPendingEmittedValueRef.current && Object.is(value, lastEmittedValueRef.current)) {
        hasPendingEmittedValueRef.current = false;
        lastEmittedValueRef.current = undefined;
        return;
      }

      hasPendingEmittedValueRef.current = false;
      lastEmittedValueRef.current = undefined;
      if (value === undefined || value === null || isNaN(value)) {
        setDisplayValue('');
        return;
      }
      if (allowDecimals && !Number.isInteger(value)) {
        const str = value.toString();
        if (!useGrouping) {
          decimalIntentRef.current = str.includes('.');
          setDisplayValue(str);
          return;
        }
        const dotIdx = str.indexOf('.');
        const intRaw = str.slice(0, dotIdx);
        const decRaw = str.slice(dotIdx + 1);
        decimalIntentRef.current = true;
        setDisplayValue(formatDecimalDisplay(intRaw, decRaw));
      } else {
        decimalIntentRef.current = false;
        setDisplayValue(useGrouping ? formatNumeric(Math.round(value), false) : value.toString());
      }
    }, [value, allowDecimals, useGrouping]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value;

      if (rawValue.trim() === '') {
        decimalIntentRef.current = false;
        setDisplayValue('');
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = emptyValue;
        onValueChange?.(emptyValue);
        return;
      }

      if (!allowDecimals) {
        // Integer-only mode (original behaviour)
        const cleanValue = rawValue.replace(/[^\d]/g, '');
        const formatted = useGrouping ? formatNumeric(cleanValue, false) : cleanValue;
        setDisplayValue(formatted);
        const numericValue = parseNumeric(formatted, false);
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = numericValue;
        onValueChange?.(numericValue);
        return;
      }

      if (!useGrouping) {
        const normalized = normalizeUngroupedDecimalInput(rawValue);

        decimalIntentRef.current = /[.,]/.test(normalized.displayValue);
        setDisplayValue(normalized.displayValue);
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = normalized.numericValue;
        onValueChange?.(normalized.numericValue);
        return;
      }

      // ── Decimal mode ────────────────────────────────────────────────────────
      // Only allow digits and dots.
      const cleaned = rawValue.replace(/[^\d.]/g, '');

      // Split on every dot to analyse the parts.
      const parts = cleaned.split('.');

      if (parts.length === 1) {
        // No dot at all → pure integer, reset decimal intent.
        decimalIntentRef.current = false;
        const intRaw = parts[0] ?? '';
        const formatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        setDisplayValue(formatted);
        const numericValue = parseInt(intRaw, 10) || 0;
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = numericValue;
        onValueChange?.(numericValue);
        return;
      }

      // There is at least one dot. Decide which is the decimal separator.
      //
      // A dot is a THOUSAND separator only if the segment after it has exactly 3 digits
      // AND is followed by another dot (or end-of-integer). The DECIMAL dot is detected when:
      //   1. The last segment has a length other than 3, OR
      //   2. `decimalIntentRef` is already true (user previously typed a decimal dot).
      //
      // This covers the ambiguous case "1.000" (last segment = "000", length = 3) where the
      // ref tells us whether it's 1000 (integer) or 1.0 (decimal with trailing zeros).
      const lastPart = parts[parts.length - 1] ?? '';
      const isDecimalIntent = decimalIntentRef.current || lastPart.length !== 3;

      if (isDecimalIntent) {
        decimalIntentRef.current = true;
        // All parts except the last form the integer; the last part is the decimal.
        const intRaw = parts.slice(0, -1).join(''); // concatenate integer segments
        const decRaw = lastPart.replace(/\D/g, ''); // only digits in decimal
        const formatted = formatDecimalDisplay(intRaw, decRaw);
        setDisplayValue(formatted);
        const numericVal = parseFloat(`${intRaw || '0'}.${decRaw}`) || 0;
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = numericVal;
        onValueChange?.(numericVal);
      } else {
        // All dots are thousand separators → pure integer.
        const intRaw = parts.join('');
        const formatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        setDisplayValue(formatted);
        const numericValue = parseInt(intRaw, 10) || 0;
        hasPendingEmittedValueRef.current = true;
        lastEmittedValueRef.current = numericValue;
        onValueChange?.(numericValue);
      }
    };

    return (
      <div className="relative w-full">
        {prefix && (
          <span className="absolute left-3 top-2.5 text-sm text-muted-foreground pointer-events-none">
            {prefix}
          </span>
        )}
        <input
          {...props}
          ref={ref}
          type="text"
          placeholder={allowDecimals ? '0.00' : '0'}
          inputMode={allowDecimals ? 'decimal' : 'numeric'}
          value={displayValue}
          onChange={handleChange}
          className={cn(
            'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-sm border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
            prefix && 'pl-7',
            suffix && 'pr-7',
            // Normal focus ring
            '[&:not([aria-invalid="true"])]:focus-visible:border-ring',
            '[&:not([aria-invalid="true"])]:focus-visible:ring-ring/50',
            '[&:not([aria-invalid="true"])]:focus-visible:ring-[3px]',
            // Error state
            'aria-invalid:border-red-500 aria-invalid:text-red-600 aria-invalid:placeholder:text-red-400',
            'aria-invalid:focus-visible:ring-red-500/30 aria-invalid:focus-visible:ring-[3px]',
            className,
          )}
        />
        {suffix && (
          <span className="absolute right-3 top-2.5 text-sm text-muted-foreground pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    );
  },
);

NumericInput.displayName = 'NumericInput';

export { NumericInput };
