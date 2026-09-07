import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { Button } from '@repo/ui/button';
import { ArrowLeft, FileSearch, Loader2, Printer } from 'lucide-react';
import Link from 'next/link';

export function AdminOrderEditorHeader({ controller }: { controller: AdminOrderEditorController }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link href={controller.backHref}>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{controller.title}</h1>
          <p className="text-sm text-muted-foreground">{controller.description}</p>
        </div>
      </div>
      <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
        {controller.canShowField('pro_forma_preview') ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer gap-2 px-5"
              size="lg"
              disabled={controller.isSubmitDisabled}
              onClick={() => controller.previewProFormaInvoice()}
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
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer gap-2 px-5"
              size="lg"
              disabled={controller.isSubmitDisabled}
              onClick={() => controller.previewProFormaInvoice('THERMAL_80')}
              aria-busy={controller.isPreviewingProForma}
              title="Preview the draft Pro forma invoice in 80mm thermal format"
            >
              <Printer className="h-4 w-4" />
              Preview 80mm
            </Button>
          </>
        ) : null}
        <Button
          className="cursor-pointer gap-2 px-6"
          size="lg"
          disabled={controller.isSubmitDisabled}
          onClick={controller.submit}
          aria-busy={controller.isSubmitting}
          title={controller.submitDisabledReason}
        >
          {controller.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {controller.submitLabel}
        </Button>
      </div>
    </div>
  );
}
