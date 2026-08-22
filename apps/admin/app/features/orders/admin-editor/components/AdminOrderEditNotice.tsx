import type { AdminOrderEditCapability } from '@repo/shared';
import { AlertTriangle, LockKeyhole } from 'lucide-react';

export function AdminOrderEditNotice({
  capability,
  hasUnsupportedComboItem,
}: {
  capability: AdminOrderEditCapability;
  hasUnsupportedComboItem: boolean;
}) {
  const warnings = [
    ...capability.warnings,
    ...(hasUnsupportedComboItem
      ? ['Product lines containing a combo are locked, but other permitted fields remain editable.']
      : []),
  ];

  if (!capability.can_edit) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-950">
        <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <p className="font-semibold">This order is locked</p>
          <p className="mt-1 text-sm text-rose-800">
            {capability.blocked_reason || 'This order cannot be edited in its current state.'}
          </p>
        </div>
      </div>
    );
  }

  if (!warnings.length) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="min-w-0">
        <p className="font-semibold">Review before saving</p>
        <ul className="mt-1 space-y-1 text-sm text-amber-800">
          {warnings.map((warning) => (
            <li key={warning}>• {warning}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
