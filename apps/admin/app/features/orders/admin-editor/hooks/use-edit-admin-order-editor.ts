'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import {
  usePreviewAdminOrderEdit,
  useUpdateAdminOrder,
} from '@/app/features/orders/hooks/useOrders';
import type {
  AdminOrderEditorController,
  AdminOrderEditorField,
} from '@/app/features/orders/admin-editor/model/controller';
import { adminOrderEditSchema } from '@/app/features/orders/admin-editor/model/schema';
import {
  buildUpdateAdminOrderPayload,
  createAdminOrderEditFieldGuard,
  mapOrderToEditorInitialState,
} from '@/app/features/orders/admin-editor/utils/edit-order';
import {
  errorMessage,
  mapValidationErrors,
  validationSummary,
} from '@/app/features/orders/admin-editor/utils/utils';
import type { AdminOrderEditDetail, AdminOrderEditPreview } from '@repo/shared';
import { useToast } from '@repo/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAdminOrderEditorState } from './use-admin-order-editor-state';

export function useEditAdminOrderEditor(detail: AdminOrderEditDetail) {
  const { order, capability } = detail;
  const router = useRouter();
  const toast = useToast();
  const editor = useAdminOrderEditorState(mapOrderToEditorInitialState(order));
  const previewMutation = usePreviewAdminOrderEdit(order.order_code);
  const updateMutation = useUpdateAdminOrder(order.order_code);
  const [editReason, setEditReason] = useState('');
  const [editReasonError, setEditReasonError] = useState<string>();
  const [preview, setPreview] = useState<AdminOrderEditPreview>();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const policyAllowsField = createAdminOrderEditFieldGuard(capability);
  const hasUnsupportedComboItem = (order.items ?? []).some((item) => !item.product_id);

  const canEditField = (field: AdminOrderEditorField) => {
    if (!capability.can_edit) return false;
    if (field === 'price_book') return false;
    if (field === 'items') return policyAllowsField(field) && !hasUnsupportedComboItem;

    return policyAllowsField(field);
  };

  const canShowField = (field: AdminOrderEditorField) =>
    !['seller', 'invoice_number', 'price_book', 'pro_forma_preview'].includes(field);

  const buildPayload = () =>
    buildUpdateAdminOrderPayload({
      order,
      form: editor.form,
      items: editor.items,
      editReason,
      canEditField,
    });

  const validate = () => {
    const parsed = adminOrderEditSchema.safeParse({
      edit_reason: editReason,
      email: editor.form.email,
      discount_amount: editor.form.discount_amount,
      shipping_fee: editor.form.shipping_fee,
      note: editor.form.note,
      created_at: editor.form.created_at,
      payment_method: canEditField('payment_method') ? editor.form.payment_type : undefined,
      items: canEditField('items') ? editor.items : undefined,
    });

    if (parsed.success) {
      setEditReasonError(undefined);
      return true;
    }

    const errors = mapValidationErrors(parsed.error.issues);
    editor.setErrors(errors);
    setEditReasonError(errors.edit_reason);
    toast.error(validationSummary(parsed.error.issues));
    return false;
  };

  const submitChanges = async () => {
    if (!capability.can_edit) {
      toast.error(capability.blocked_reason || 'This order cannot be edited');
      return;
    }
    if (!validate()) return;

    try {
      const result = await previewMutation.mutateAsync(buildPayload());
      if (!result.changed_fields.length) {
        toast.info('No changes to save');
        return;
      }
      setPreview(result);
      setIsConfirmationOpen(true);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to review order changes'));
    }
  };

  const saveChanges = useFormSave(
    editor.isDirty,
    !capability.can_edit || previewMutation.isPending || updateMutation.isPending,
    submitChanges,
  );
  const submit = async () => {
    await saveChanges();
  };

  const discardChanges = () => {
    editor.discardChanges();
    setEditReason('');
    setEditReasonError(undefined);
    setPreview(undefined);
    setIsConfirmationOpen(false);
  };

  const confirmUpdate = async () => {
    try {
      const updatedOrder = await updateMutation.mutateAsync(buildPayload());
      setIsConfirmationOpen(false);
      toast.success(`Order ${updatedOrder.order_code} updated`);
      router.push(`/orders/${encodeURIComponent(updatedOrder.order_code)}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to update order'));
    }
  };

  const controller: AdminOrderEditorController = {
    ...editor,
    isDirty: editor.isDirty || editReason !== '',
    discardChanges,
    mode: 'edit',
    title: `Edit ${order.order_code}`,
    description: 'Update the order safely with inventory, payment, and invoice reconciliation.',
    submitLabel: 'Update order',
    backHref: `/orders/${encodeURIComponent(order.order_code)}`,
    isSubmitting: updateMutation.isPending,
    isPreviewingProForma: previewMutation.isPending,
    isSubmitDisabled: !capability.can_edit || previewMutation.isPending || updateMutation.isPending,
    submitDisabledReason: capability.can_edit
      ? undefined
      : capability.blocked_reason || 'This order cannot be edited',
    canEditField,
    canShowField,
    previewProFormaInvoice: async () => undefined,
    submit,
  };

  return {
    controller,
    capability,
    editReason,
    editReasonError,
    setEditReason: (value: string) => {
      setEditReason(value);
      setEditReasonError(undefined);
    },
    preview,
    isConfirmationOpen,
    setIsConfirmationOpen,
    isConfirming: updateMutation.isPending,
    confirmUpdate,
    hasUnsupportedComboItem,
  };
}
