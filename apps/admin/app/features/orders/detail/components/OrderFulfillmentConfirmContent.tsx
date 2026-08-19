import { AlertTriangle } from 'lucide-react';

export function OrderFulfillmentConfirmContent({
  description,
  warningIssues,
}: {
  description: string;
  warningIssues: string[];
}) {
  return (
    <>
      <span className="block">{description}</span>
      {warningIssues.length > 0 ? (
        <span className="mt-3 block rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-amber-950">
          <span className="flex items-start gap-2 font-semibold">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            Missing customer information
          </span>
          <span className="mt-2 block space-y-1 pl-6 text-sm">
            {warningIssues.map((issue) => (
              <span key={issue} className="block">
                • {issue}
              </span>
            ))}
          </span>
          <span className="mt-2 block pl-6 text-xs text-amber-800">
            You can continue, but please confirm that this is intentional.
          </span>
        </span>
      ) : null}
    </>
  );
}
