import { ProductImportSession } from '@/app/features/product-import/api/product-import.api';

export function SummaryPanel({ session }: { session: ProductImportSession }) {
  return (
    <div className="grid gap-3 md:grid-cols-5">
      <Metric label="Rows" value={session.summary.total_rows} />
      <Metric label="Products" value={session.summary.total_products} />
      <Metric label="Selected" value={session.summary.selected_products} />
      <Metric label="Warnings" value={session.summary.warning_products} />
      <Metric label="Errors" value={session.summary.error_products} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-background p-3">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}
