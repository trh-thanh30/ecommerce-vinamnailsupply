'use client';

import { AdminOrderEditorView } from '@/app/views/orders/AdminOrderEditorView';
import { useCreateAdminOrderEditor } from '../hooks/use-create-admin-order-editor';

export function CreateAdminOrderEditor() {
  const controller = useCreateAdminOrderEditor();

  return <AdminOrderEditorView controller={controller} />;
}
