import { Card, CardContent } from '@repo/ui/card';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export function OrderReadinessCard({
  readinessIssues,
  isPickup,
}: {
  readinessIssues: string[];
  isPickup: boolean;
}) {
  const isReady = readinessIssues.length === 0;

  return (
    <Card className="rounded-2xl border bg-white shadow-sm">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-start gap-3">
          <div
            className={
              isReady
                ? 'rounded-full bg-emerald-50 p-2 text-emerald-600'
                : 'rounded-full bg-amber-50 p-2 text-amber-600'
            }
          >
            {isReady ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {isPickup ? 'Ready for collection' : 'Ready to ship'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {isReady
                ? isPickup
                  ? 'Payment and collection details are ready.'
                  : 'Items, payment, and delivery details are ready.'
                : 'Review the checklist before continuing from the action bar above.'}
            </p>
          </div>
        </div>

        {!isReady ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-900">
              Checklist
            </p>
            <ul className="space-y-1.5">
              {readinessIssues.map((issue) => (
                <li key={issue} className="flex gap-2 text-xs leading-relaxed text-amber-900">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
