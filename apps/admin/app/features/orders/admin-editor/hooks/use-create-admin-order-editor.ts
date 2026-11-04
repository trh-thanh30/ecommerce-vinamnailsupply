'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import {
  useCreateAdminOrder,
  usePreviewAdminOrderProForma,
} from '@/app/features/orders/hooks/useOrders';
import { useToast } from '@repo/shared';
import { useRouter } from 'next/navigation';
import { createAdminOrderSchema } from '../model/schema';
import { useAdminOrderEditorState } from './use-admin-order-editor-state';
import {
  buildCreateAdminOrderPayload,
  errorMessage,
  mapValidationErrors,
  validationSummary,
} from '../utils/utils';

function renderProFormaLoadingState(previewWindow: Window) {
  previewWindow.opener = null;
  previewWindow.document.title = 'Preparing Pro forma invoice';
  previewWindow.document.body.innerHTML = `
    <style>
      @keyframes pro-forma-spin { to { transform: rotate(360deg); } }
      html, body { min-height: 100%; margin: 0; }
      .pro-forma-loader {
        width: 36px;
        height: 36px;
        margin: 0 auto 22px;
        border: 3px solid #cbd5e1;
        border-top-color: #0f172a;
        border-radius: 9999px;
        animation: pro-forma-spin .8s linear infinite;
      }
      @media (prefers-reduced-motion: reduce) {
        .pro-forma-loader { animation: none; border-color: #0f172a #cbd5e1 #cbd5e1; }
      }
    </style>
    <main style="min-height:100vh;display:grid;place-items:center;background:#f8fafc;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">
      <div role="status" aria-live="polite" style="text-align:center">
        <div class="pro-forma-loader" aria-hidden="true"></div>
        <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#64748b">Draft document</div>
        <div style="margin-top:10px;font-size:18px;font-weight:700">Preparing Pro forma invoice…</div>
      </div>
    </main>
  `;
}

export function useCreateAdminOrderEditor() {
  const router = useRouter();
  const toast = useToast();
  const editor = useAdminOrderEditorState();
  const createOrder = useCreateAdminOrder();
  const previewProForma = usePreviewAdminOrderProForma();

  const validatePayload = () => {
    const payload = buildCreateAdminOrderPayload(editor.form, editor.items);
    const parsed = createAdminOrderSchema.safeParse(payload);

    if (!parsed.success) {
      editor.setErrors(mapValidationErrors(parsed.error.issues));
      toast.error(validationSummary(parsed.error.issues));
      return null;
    }

    return payload;
  };

  const submitOrder = async () => {
    const payload = validatePayload();
    if (!payload) return;

    try {
      const order = await createOrder.mutateAsync(payload);
      if (payload.payment.type === 'STRIPE') {
        const paymentLinkUrl = order.payments?.[0]?.payment_link_url;
        if (paymentLinkUrl && navigator.clipboard) {
          try {
            await navigator.clipboard.writeText(paymentLinkUrl);
            toast.success('Admin order created and Stripe payment link copied');
          } catch {
            toast.success('Admin order created and Stripe payment link generated');
          }
        } else {
          toast.success('Admin order created and Stripe payment link generated');
        }
      } else {
        toast.success('Admin order created');
      }
      router.push(`/orders/${order.order_code}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to create order'));
    }
  };

  const saveOrder = useFormSave(
    editor.isDirty,
    createOrder.isPending || previewProForma.isPending,
    submitOrder,
    'create',
  );
  const submit = async () => {
    await saveOrder();
  };

  const previewProFormaInvoice = async () => {
    const payload = validatePayload();
    if (!payload) return;

    const previewWindow = window.open('', '_blank');
    if (!previewWindow) {
      toast.error('Preview was blocked. Please allow pop-ups for this site and try again.');
      return;
    }

    renderProFormaLoadingState(previewWindow);

    try {
      const blob = await previewProForma.mutateAsync(payload);
      const pdfBlob =
        blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(pdfBlob);

      previewWindow.location.replace(pdfUrl);
      window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
    } catch (error) {
      previewWindow.close();
      toast.error(errorMessage(error, 'Failed to preview Pro forma invoice'));
    }
  };

  return {
    ...editor,
    mode: 'create' as const,
    title: 'Create Order',
    description: 'Create a real order for registered or offline customers.',
    submitLabel: 'Create Order',
    backHref: '/orders',
    isSubmitting: createOrder.isPending,
    isPreviewingProForma: previewProForma.isPending,
    isSubmitDisabled: createOrder.isPending || previewProForma.isPending,
    canEditField: () => true,
    canShowField: () => true,
    previewProFormaInvoice,
    submit,
  };
}
