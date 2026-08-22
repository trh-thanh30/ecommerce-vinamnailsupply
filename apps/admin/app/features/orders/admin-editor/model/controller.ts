import type { AdminOrderEditorState } from '../hooks/use-admin-order-editor-state';

export type AdminOrderEditorField =
  | 'items'
  | 'price_book'
  | 'customer'
  | 'shipping'
  | 'payment'
  | 'seller'
  | 'invoice_number'
  | 'created_at'
  | 'note';

export type AdminOrderEditorController = AdminOrderEditorState & {
  mode: 'create' | 'edit';
  title: string;
  description: string;
  submitLabel: string;
  isSubmitting: boolean;
  isPreviewingProForma: boolean;
  canEditField: (field: AdminOrderEditorField) => boolean;
  previewProFormaInvoice: () => Promise<void>;
  submit: () => Promise<void>;
};
