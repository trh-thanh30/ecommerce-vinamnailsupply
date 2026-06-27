import { AlertCircle } from 'lucide-react';
import type { OrderStatusAction } from '../types';

export function OrderActionWarning({
  nextStatusAction,
  canRunNextStatusAction,
  issues,
}: {
  nextStatusAction?: OrderStatusAction;
  canRunNextStatusAction: boolean;
  issues: string[];
}) {
  if (!nextStatusAction || canRunNextStatusAction || !issues.length) return null;

  return (
    <div className="rounded-md w-fit border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">{nextStatusAction.label} is not available yet</p>
          <p className="mt-1 text-xs text-amber-800">{issues[0]}</p>
        </div>
      </div>
    </div>
  );
}
