'use client';

import { useAdminOrderForEdit } from '@/app/features/orders/hooks/useOrders';
import { AdminOrderEditorView } from '@/app/views/orders/AdminOrderEditorView';
import type { AdminOrderEditDetail } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Skeleton } from '@repo/ui/skeleton';
import { ArrowLeft, RefreshCcw } from 'lucide-react';
import Link from 'next/link';
import { AdminOrderEditConfirmContent } from './AdminOrderEditConfirmContent';
import { AdminOrderEditNotice } from './AdminOrderEditNotice';
import { AdminOrderEditReasonCard } from './AdminOrderEditReasonCard';
import { useEditAdminOrderEditor } from '../hooks/use-edit-admin-order-editor';

function EditOrderLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[34rem] rounded-xl" />
        <Skeleton className="h-[28rem] rounded-xl" />
      </div>
    </div>
  );
}

function EditOrderUnavailable({ orderCode, retry }: { orderCode: string; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-16">
      <Card>
        <CardContent className="space-y-4 p-8 text-center">
          <p className="text-lg font-semibold">Unable to load order editor</p>
          <p className="text-sm text-muted-foreground">
            Order {orderCode} could not be loaded. It may no longer exist or you may not have
            access.
          </p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" asChild>
              <Link href={`/orders/${encodeURIComponent(orderCode)}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to order
              </Link>
            </Button>
            <Button onClick={retry}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Try again
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function LoadedEditAdminOrderEditor({ detail }: { detail: AdminOrderEditDetail }) {
  const editor = useEditAdminOrderEditor(detail);

  return (
    <>
      <AdminOrderEditorView
        controller={editor.controller}
        notice={
          <AdminOrderEditNotice
            capability={editor.capability}
            hasUnsupportedComboItem={editor.hasUnsupportedComboItem}
          />
        }
        sidebarBeforeSubmit={
          <AdminOrderEditReasonCard
            value={editor.editReason}
            error={editor.editReasonError}
            disabled={!editor.capability.can_edit || editor.isConfirming}
            onChange={editor.setEditReason}
          />
        }
      />

      {editor.preview ? (
        <ConfirmDialog
          open={editor.isConfirmationOpen}
          onOpenChange={editor.setIsConfirmationOpen}
          contentClassName="max-w-xl md:max-w-2xl"
          title="Apply order changes?"
          description={
            <AdminOrderEditConfirmContent preview={editor.preview} reason={editor.editReason} />
          }
          confirmText={editor.isConfirming ? 'Saving changes…' : 'Apply changes'}
          cancelText="Keep editing"
          isConfirming={editor.isConfirming}
          onConfirm={editor.confirmUpdate}
        />
      ) : null}
    </>
  );
}

export function EditAdminOrderEditor({ orderCode }: { orderCode: string }) {
  const query = useAdminOrderForEdit(orderCode);

  if (query.isLoading) return <EditOrderLoading />;
  if (!query.data) {
    return <EditOrderUnavailable orderCode={orderCode} retry={() => void query.refetch()} />;
  }

  return <LoadedEditAdminOrderEditor detail={query.data} />;
}
