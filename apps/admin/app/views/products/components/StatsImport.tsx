import { ProductImportSession } from '@/app/features/product-import/api/product-import.api';
import { cn } from '@repo/ui/lib/utils';
import { AlertTriangle, CheckCircle2, CircleX, Database, Package } from 'lucide-react';
import type { ComponentType } from 'react';

export function SummaryPanel({ session }: { session: ProductImportSession }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
      <Metric label="Rows" value={session.summary.total_rows} icon={Database} />
      <Metric label="Products" value={session.summary.total_products} icon={Package} />
      <Metric label="Selected" value={session.summary.selected_products} icon={CheckCircle2} />
      <Metric
        label="Warnings"
        value={session.summary.warning_products}
        icon={AlertTriangle}
        tone={session.summary.warning_products > 0 ? 'warning' : 'neutral'}
      />
      <Metric
        label="Errors"
        value={session.summary.error_products}
        icon={CircleX}
        tone={session.summary.error_products > 0 ? 'error' : 'neutral'}
      />
    </div>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  tone?: 'neutral' | 'warning' | 'error';
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-md border bg-background p-3',
        tone === 'warning' && 'border-amber-200 bg-amber-50/60',
        tone === 'error' && 'border-red-200 bg-red-50/60',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="truncate text-xs font-medium text-muted-foreground">{label}</div>
        <Icon
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground',
            tone === 'warning' && 'text-amber-600',
            tone === 'error' && 'text-red-600',
          )}
        />
      </div>
      <div className="mt-2 truncate text-xl font-semibold tabular-nums sm:text-2xl">
        {value.toLocaleString()}
      </div>
    </div>
  );
}
