'use client';

import { useDiscardConfirmation } from '@/app/components/ui/discard-button';
import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { AdminOrderCustomerSection } from '@/app/features/orders/admin-editor/components/AdminOrderCustomerSection';
import { AdminOrderEditorHeader } from '@/app/features/orders/admin-editor/components/AdminOrderEditorHeader';
import { AdminOrderDetailsSection } from '@/app/features/orders/admin-editor/components/AdminOrderDetailsSection';
import { AdminOrderProductsSection } from '@/app/features/orders/admin-editor/components/AdminOrderProductsSection';
import { AdminOrderShippingAddressSection } from '@/app/features/orders/admin-editor/components/AdminOrderShippingAddressSection';
import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { useRef, type ReactNode } from 'react';

export function AdminOrderEditorView({
  controller,
  notice,
  sidebarBeforeSubmit,
}: {
  controller: AdminOrderEditorController;
  notice?: ReactNode;
  sidebarBeforeSubmit?: ReactNode;
}) {
  const actionsRef = useRef<HTMLDivElement>(null);
  const isBusy = controller.isSubmitting || controller.isPreviewingProForma;
  const { requestBack } = useUnsavedChangesGuard({
    backHref: controller.backHref,
    isDirty: controller.isDirty,
    isSubmitting: isBusy,
  });
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(
    controller.isDirty,
    controller.discardChanges,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10">
      {confirmationDialog}
      <AdminOrderEditorHeader
        controller={controller}
        actionsRef={actionsRef}
        onBack={requestBack}
        onDiscard={requestDiscard}
      />
      {notice}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-2.5">
          <AdminOrderProductsSection controller={controller} />
          <AdminOrderShippingAddressSection controller={controller} />
        </div>

        <div className="min-w-0 flex flex-col gap-2.5 xl:sticky xl:top-4">
          <AdminOrderCustomerSection controller={controller} />
          <AdminOrderDetailsSection controller={controller} />
          {sidebarBeforeSubmit}
        </div>
      </div>
      <MobileFormActions
        actionsRef={actionsRef}
        isDirty={controller.isDirty}
        isSubmitting={isBusy}
        canSave={!controller.isSubmitDisabled}
        saveLabel={controller.mode === 'create' ? 'Create' : 'Update'}
        onBack={requestBack}
        onDiscard={requestDiscard}
        onSave={controller.submit}
      />
    </div>
  );
}
