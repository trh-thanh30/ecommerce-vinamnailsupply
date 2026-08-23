import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Textarea } from '@repo/ui/textarea';
import { ClipboardPenLine } from 'lucide-react';

export function AdminOrderEditReasonCard({
  value,
  error,
  disabled,
  onChange,
}: {
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Card className="border-slate-200 ">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-gray-900">
          <ClipboardPenLine className="h-4 w-4 text-amber-300" />
          Audit reason
          <span className="text-xs font-normal text-slate-500">(optional)</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Textarea
          value={value}
          maxLength={500}
          disabled={disabled}
          className="min-h-24 placeholder:text-slate-500"
          placeholder="Why is this order being changed? (optional)"
          onChange={(event) => onChange(event.target.value)}
        />
        <div className="flex items-start justify-between gap-3 text-xs">
          <span className={error ? 'text-red-500' : 'text-slate-500'}>
            {error || 'Add context for this change in the Activity Timeline.'}
          </span>
          <span className="shrink-0 text-slate-500">{value.length}/500</span>
        </div>
      </CardContent>
    </Card>
  );
}
