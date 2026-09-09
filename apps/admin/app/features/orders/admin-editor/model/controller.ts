import type { AdminOrderEditorState } from '../hooks/use-admin-order-editor-state';

export type AdminOrderEditorField =
  | 'items'
  | 'price_book'
  | 'customer_id'
  | 'address_id'
  | 'receiver_name'
  | 'email'
  | 'receiver_phone'
  | 'shipping_address'
  | 'zip_code'
  | 'discount_amount'
  | 'shipping_fee'
  | 'payment'
  | 'fulfillment_method'
  | 'seller'
  | 'invoice_number'
  | 'created_at'
  | 'note'
  | 'pro_forma_preview';

export type AdminOrderEditorController = AdminOrderEditorState & {
  mode: 'create' | 'edit';
  title: string;
  description: string;
  submitLabel: string;
  backHref: string;
  isSubmitting: boolean;
  isPreviewingProForma: boolean;
  isSubmitDisabled: boolean;
  submitDisabledReason?: string;
  canEditField: (field: AdminOrderEditorField) => boolean;
  canShowField: (field: AdminOrderEditorField) => boolean;
  previewProFormaInvoice: (format?: 'A4' | 'THERMAL_80') => Promise<void>;
  submit: () => Promise<void>;
};
