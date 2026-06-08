import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { Button } from '@repo/ui/button';
import { Calendar } from '@repo/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { CalendarIcon } from 'lucide-react';
import { ManualOrderErrorText, ManualOrderField } from './ManualOrderFields';

export function ManualOrderInvoiceSection({
  controller,
}: {
  controller: ManualOrderFormController;
}) {
  const { form, formErrors, isVoid, setFormValue } = controller;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Invoice</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ManualOrderField
          label="Invoice number"
          value={form.invoice_number}
          disabled={isVoid}
          placeholder="Auto-generated, e.g. INV000123"
          error={formErrors.invoice_number}
          onChange={(value) => setFormValue('invoice_number', value)}
        />
        <InvoiceDatePicker
          value={form.invoice_date}
          disabled={isVoid}
          error={formErrors.invoice_date}
          onChange={(value) => setFormValue('invoice_date', value)}
        />
        <div>
          <label className="text-sm font-medium leading-none">Customer tier</label>
          <Select
            value={form.customer_tier}
            disabled={isVoid}
            onValueChange={(value) =>
              setFormValue('customer_tier', value as 'MEMBER' | 'WHOLESALE')
            }
          >
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEMBER">Member</SelectItem>
              <SelectItem value="WHOLESALE">Wholesale</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

function InvoiceDatePicker({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const selectedDate = parseDateValue(value);

  return (
    <div>
      <Label>Invoice date</Label>
      <div className="mt-1 flex min-w-0 gap-2">
        <Input
          value={value}
          placeholder="YYYY-MM-DD"
          disabled={disabled}
          className="min-w-0 flex-1"
          onChange={(event) => onChange(event.target.value)}
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={disabled}
              aria-label="Pick invoice date"
              className="shrink-0"
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={(date) => {
                if (date) onChange(toDateValue(date));
              }}
            />
          </PopoverContent>
        </Popover>
      </div>
      <ManualOrderErrorText message={error} />
    </div>
  );
}

function parseDateValue(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return undefined;

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
