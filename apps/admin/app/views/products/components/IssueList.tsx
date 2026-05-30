import { ProductImportDraftItem } from '@/app/features/product-import/api/product-import.api';
import { CheckCircle2, XCircle } from 'lucide-react';

export function IssueList({ item }: { item: ProductImportDraftItem }) {
  const issues = [...item.errors, ...item.warnings];
  if (!issues.length) {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs text-emerald-700"
        title="This product has no import issues and can be committed."
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        Ready to import
      </span>
    );
  }
  return (
    <div className="space-y-1">
      {issues.slice(0, 3).map((issue, index) => (
        <div
          key={`${issue.code}-${index}`}
          className="flex items-start gap-1 text-xs text-muted-foreground"
        >
          <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
          <span>{issue.message}</span>
        </div>
      ))}
      {issues.length > 3 && (
        <div className="text-xs text-muted-foreground">+{issues.length - 3} more</div>
      )}
    </div>
  );
}
