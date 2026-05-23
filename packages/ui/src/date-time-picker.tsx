'use client';

import { format } from 'date-fns';
import { CalendarIcon, X } from 'lucide-react';
import * as React from 'react';
import { Button } from './button';
import { Calendar } from './calendar';
import { Input } from './input';
import { cn } from './lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface DateTimePickerProps {
  id?: string;
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function toDateTimeValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function parseLocalDateTime(value?: string | null) {
  if (!value) return null;

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?$/);
  if (!match) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const [, year, month, day, hour = '00', minute = '00'] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return date;
}

function parseManualDateTime(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?$/);
  const ukMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);

  const parts = isoMatch
    ? {
        year: Number(isoMatch[1]),
        month: Number(isoMatch[2]),
        day: Number(isoMatch[3]),
        hour: Number(isoMatch[4] ?? 0),
        minute: Number(isoMatch[5] ?? 0),
      }
    : ukMatch
      ? {
          year: Number(ukMatch[3]),
          month: Number(ukMatch[2]),
          day: Number(ukMatch[1]),
          hour: Number(ukMatch[4] ?? 0),
          minute: Number(ukMatch[5] ?? 0),
        }
      : null;

  if (!parts || parts.hour > 23 || parts.minute > 59) return null;

  const date = new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  if (
    date.getFullYear() !== parts.year ||
    date.getMonth() !== parts.month - 1 ||
    date.getDate() !== parts.day
  ) {
    return null;
  }

  return date;
}

function formatDisplayValue(value?: string | null) {
  const date = parseLocalDateTime(value);
  return date ? format(date, 'yyyy-MM-dd HH:mm') : '';
}

export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = 'yyyy-mm-dd hh:mm',
  disabled,
  className,
}: DateTimePickerProps) {
  const selectedDate = React.useMemo(() => parseLocalDateTime(value), [value]);
  const [draft, setDraft] = React.useState(() => formatDisplayValue(value));

  React.useEffect(() => {
    setDraft(formatDisplayValue(value));
  }, [value]);

  const handleManualBlur = () => {
    if (!draft.trim()) {
      onChange(null);
      return;
    }

    const nextDate = parseManualDateTime(draft);
    if (nextDate) {
      onChange(toDateTimeValue(nextDate));
      setDraft(format(nextDate, 'yyyy-MM-dd HH:mm'));
      return;
    }

    setDraft(formatDisplayValue(value));
  };

  const handleDateSelect = (date?: Date) => {
    if (!date) return;

    const current = selectedDate ?? new Date();
    const nextDate = new Date(date);
    nextDate.setHours(current.getHours(), current.getMinutes(), 0, 0);
    onChange(toDateTimeValue(nextDate));
  };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const [hour = '0', minute = '0'] = event.target.value.split(':');
    const nextDate = selectedDate ? new Date(selectedDate) : new Date();
    nextDate.setHours(Number(hour), Number(minute), 0, 0);
    onChange(toDateTimeValue(nextDate));
  };

  return (
    <div className={cn('flex min-w-0 gap-2', className)}>
      <Input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleManualBlur}
        placeholder={placeholder}
        disabled={disabled}
        className="min-w-0 flex-1"
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            aria-label="Pick date and time"
            className="shrink-0"
          >
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" side="top" className="w-auto p-0" sideOffset={8}>
          <div className="space-y-3 p-3">
            <Calendar
              mode="single"
              selected={selectedDate ?? undefined}
              onSelect={handleDateSelect}
              defaultMonth={selectedDate ?? undefined}
            />
            <div className="flex items-center gap-2 border-t pt-3">
              <Input
                type="time"
                value={selectedDate ? format(selectedDate, 'HH:mm') : ''}
                onChange={handleTimeChange}
                className="h-9"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)}>
                <X className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
