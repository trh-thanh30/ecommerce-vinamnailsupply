import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { Button } from '@repo/ui/button';
import { ArrowLeft, FileSearch, Loader2, RotateCcw, Save } from 'lucide-react';
import Link from 'next/link';
import type { RefObject } from 'react';

export function AdminOrderEditorHeader({
  controller,
  actionsRef,
  onBack,
  onDiscard,
}: {
  controller: AdminOrderEditorController;
  actionsRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
        >
          <Link
            href={controller.backHref}
            onNavigate={(event) => {
              event.preventDefault();
              onBack();
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="w-full min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{controller.title}</h1>
          <p className="text-sm text-muted-foreground">{controller.description}</p>
        </div>
      </div>
      <div ref={actionsRef} className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        {controller.canShowField('pro_forma_preview') ? (
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer gap-2 px-5"
            size="lg"
            disabled={controller.isSubmitDisabled}
            onClick={controller.previewProFormaInvoice}
            aria-busy={controller.isPreviewingProForma}
            title="Preview the draft Pro forma invoice in a new tab"
          >
            {controller.isPreviewingProForma ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSearch className="h-4 w-4" />
            )}
            {controller.isPreviewingProForma ? 'Preparing preview…' : 'Preview Pro forma'}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onDiscard}
          disabled={
            !controller.isDirty || controller.isSubmitting || controller.isPreviewingProForma
          }
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Discard
        </Button>
        <Button
          className="cursor-pointer gap-2 px-6"
          size="lg"
          disabled={controller.isSubmitDisabled}
          onClick={controller.submit}
          aria-busy={controller.isSubmitting}
          title={controller.submitDisabledReason}
        >
          {controller.isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {controller.submitLabel}
        </Button>
      </div>
    </div>
  );
}
