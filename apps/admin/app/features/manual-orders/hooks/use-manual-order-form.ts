import { commonApi, type AddressSuggestion } from '@/app/features/common/api/common.api';
import { useTaxCategories } from '@/app/features/tax-categories/hooks/use-tax-categories';
import { useDebounce } from '@/app/hooks/use-debounce';
import {
  manualOrderSchema,
  offlineManualOrderCustomerSchema,
} from '@/app/schema/manual-order.schema';
import {
  usePrintInvoice,
  useToast,
  type ManualOrderCustomerSuggestion,
  type ManualOrderProductSuggestion,
} from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  useCreateManualOrder,
  useCreateOfflineCustomer,
  useManualOrder,
  useManualOrderCustomerSuggestions,
  useManualOrderProductSuggestions,
  useSubmitManualOrder,
  useUpdateManualOrder,
  useVoidManualOrder,
} from './use-manual-orders';
import type { ManualOrderPayload } from '../api/manual-order.api';
import {
  blankManualOrderForm,
  blankOfflineCustomer,
  type DraftItem,
  type EditableItemDraft,
  type FormErrors,
  type ManualOrderFormState,
} from '../types/manual-order-form.types';
import {
  calculateGrandTotal,
  calculateItemsVat,
  errorMessage,
  errorsFromZod,
  formatAddressSuggestion,
  itemKey,
  toDateInput,
  toPayloadItem,
} from '../utils/manual-order-form.utils';

type UseManualOrderFormArgs = {
  mode: 'create' | 'edit';
  manualOrderCode?: string;
};

export function useManualOrderForm({ mode, manualOrderCode }: UseManualOrderFormArgs) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const { data: existing, isLoading } = useManualOrder(manualOrderCode);
  const createManualOrder = useCreateManualOrder();
  const updateManualOrder = useUpdateManualOrder(manualOrderCode || '');
  const submitManualOrder = useSubmitManualOrder();
  const voidManualOrder = useVoidManualOrder();
  const createOfflineCustomer = useCreateOfflineCustomer();
  const { data: taxCategories = [] } = useTaxCategories();
  const { isPrintingInvoice, printInvoice } = usePrintInvoice();

  const [form, setForm] = useState(blankManualOrderForm);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [isCustomerMenuOpen, setIsCustomerMenuOpen] = useState(false);
  const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);
  const [isAddressMenuOpen, setIsAddressMenuOpen] = useState(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [isItemEditorOpen, setIsItemEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EditableItemDraft | null>(null);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [offlineCustomerErrors, setOfflineCustomerErrors] = useState<FormErrors>({});
  const [offlineCustomer, setOfflineCustomer] = useState(blankOfflineCustomer);

  const debouncedCustomerQuery = useDebounce(customerQuery, 250);
  const debouncedProductQuery = useDebounce(productQuery, 250);
  const debouncedAddressQuery = useDebounce(addressQuery, 500);
  const customerSuggestions = useManualOrderCustomerSuggestions(debouncedCustomerQuery);
  const productSuggestions = useManualOrderProductSuggestions(
    debouncedProductQuery,
    form.customer_id || undefined,
  );
  const addressSuggestions = useQuery({
    queryKey: ['manual-orders', 'address-suggestions', debouncedAddressQuery.trim()],
    queryFn: () => commonApi.searchAddresses(debouncedAddressQuery.trim()),
    enabled: debouncedAddressQuery.trim().length >= 1,
    staleTime: 30 * 1000,
  });

  const isSubmitting =
    createManualOrder.isPending ||
    updateManualOrder.isPending ||
    submitManualOrder.isPending ||
    voidManualOrder.isPending;
  const isVoid = existing?.status === 'VOID';

  const computedSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.total_price || 0), 0),
    [items],
  );
  const computedVatAmount = useMemo(() => calculateItemsVat(items), [items]);

  const setFormValue = <Key extends keyof ManualOrderFormState>(
    key: Key,
    value: ManualOrderFormState[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormErrors((current) => ({ ...current, [key]: undefined }));
  };

  const setOfflineCustomerValue = <Key extends keyof typeof offlineCustomer>(
    key: Key,
    value: (typeof offlineCustomer)[Key],
  ) => {
    setOfflineCustomer((current) => ({ ...current, [key]: value }));
    setOfflineCustomerErrors((current) => ({ ...current, [key]: undefined }));
  };

  useEffect(() => {
    if (!existing) return;
    setForm({
      customer_id: existing.customer_id,
      address_id: existing.address_id || '',
      customer_tier: existing.customer_tier,
      invoice_number: existing.invoice_number,
      invoice_date: toDateInput(existing.invoice_date),
      receiver_name: existing.receiver_name,
      email: existing.email,
      receiver_phone: existing.receiver_phone,
      shipping_address: existing.shipping_address,
      zip_code: existing.zip_code,
      address_line1: existing.address_line1 || existing.address?.address_line1 || '',
      address_line2: existing.address_line2 || existing.address?.address_line2 || '',
      city: existing.city || existing.address?.city || '',
      state: existing.state || existing.address?.state || '',
      country: existing.country || existing.address?.country || 'United Kingdom (UK)',
      postal_code: existing.postal_code || existing.address?.postal_code || existing.zip_code,
      subtotal: existing.subtotal,
      discount_amount: existing.discount_amount,
      shipping_fee: existing.shipping_fee,
      vat_enabled: existing.vat_enabled,
      vat_rate: Number(existing.vat_rate ?? 0),
      vat_label: existing.vat_label || 'VAT',
      vat_amount: Number(existing.vat_amount ?? 0),
      tax_mode: existing.tax_mode || 'INCLUDED',
      total_amount: existing.total_amount,
      note: existing.note || '',
    });
    setCustomerQuery(existing.receiver_name);
    setItems(existing.items.map((item) => ({ ...item, key: item.id || itemKey() })));
  }, [existing]);

  const applyCustomer = (customer: ManualOrderCustomerSuggestion) => {
    setForm((current) => ({
      ...current,
      customer_id: customer.id,
      address_id: customer.address_id || '',
      customer_tier: customer.customer_tier,
      receiver_name: customer.name,
      email: customer.email,
      receiver_phone: customer.phone || '',
      shipping_address: customer.address,
      zip_code: customer.postcode,
      address_line1: customer.address_line1 || customer.address,
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      country: customer.country || 'United Kingdom (UK)',
      postal_code: customer.postal_code || customer.postcode,
    }));
    setFormErrors((current) => ({
      ...current,
      customer_id: undefined,
      receiver_name: undefined,
      email: undefined,
      receiver_phone: undefined,
      shipping_address: undefined,
      zip_code: undefined,
      address_line1: undefined,
      city: undefined,
      country: undefined,
      postal_code: undefined,
    }));
    setCustomerQuery(customer.name);
    setIsCustomerMenuOpen(false);
  };

  const syncTotals = (nextItems = items, patch: Partial<ManualOrderFormState> = {}) => {
    const subtotal = nextItems.reduce((sum, item) => sum + Number(item.total_price || 0), 0);
    const vatAmount = calculateItemsVat(nextItems);

    setForm((current) => ({
      ...current,
      ...patch,
      subtotal,
      vat_enabled: vatAmount > 0,
      vat_amount: vatAmount,
      total_amount: calculateGrandTotal({
        subtotal,
        discount: patch.discount_amount ?? current.discount_amount,
        shipping: patch.shipping_fee ?? current.shipping_fee,
        vat: vatAmount,
        taxMode: patch.tax_mode ?? current.tax_mode,
      }),
    }));
  };

  const recalculateTotals = () => syncTotals();

  const applyAddress = (address: AddressSuggestion) => {
    const snapshot = formatAddressSuggestion(address);
    setForm((current) => ({
      ...current,
      address_id: '',
      address_line1: address.address_line1,
      address_line2: address.address_line2 || '',
      city: address.city,
      state: address.state || '',
      country: address.country || 'United Kingdom',
      postal_code: address.postal_code,
      zip_code: address.postal_code,
      shipping_address: snapshot,
    }));
    setFormErrors((current) => ({
      ...current,
      address_line1: undefined,
      city: undefined,
      country: undefined,
      postal_code: undefined,
      zip_code: undefined,
      shipping_address: undefined,
    }));
    setAddressQuery(address.display_name);
    setIsAddressMenuOpen(false);
  };

  const addProduct = (product: ManualOrderProductSuggestion) => {
    const item: DraftItem = {
      key: itemKey(),
      product_id: product.product_id,
      variant_id: product.variant_id,
      name: product.name,
      sku: product.sku,
      image_url: product.image_url,
      attributes: product.attributes,
      unit_price: product.unit_price,
      quantity: 1,
      total_price: product.unit_price,
      tax_category_id: product.tax_category_id,
      tax_category_code: product.tax_category_code,
      tax_category_name: product.tax_category_name,
      tax_rate: product.tax_rate,
      tax_amount: 0,
      tax_label: product.tax_label || 'VAT',
    };
    const nextItems = [...items, item];
    setItems(nextItems);
    setProductQuery('');
    setIsProductMenuOpen(false);
    setFormErrors((current) => ({ ...current, items: undefined }));
    syncTotals(nextItems);
  };

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    const itemIndex = items.findIndex((item) => item.key === key);
    const nextItems = items.map((item) => {
      if (item.key !== key) return item;
      const next = { ...item, ...patch };
      if ('quantity' in patch || 'unit_price' in patch) {
        next.total_price = Number(next.quantity || 0) * Number(next.unit_price || 0);
      }
      return next;
    });
    setItems(nextItems);
    if (itemIndex >= 0) {
      setFormErrors((current) => {
        const next: FormErrors = { ...current, items: undefined };
        Object.keys(patch).forEach((field) => {
          next[`items.${itemIndex}.${field}`] = undefined;
        });
        return next;
      });
    }
    syncTotals(nextItems);
  };

  const removeItem = (key: string) => {
    const nextItems = items.filter((item) => item.key !== key);
    setItems(nextItems);
    setFormErrors((current) => ({ ...current, items: undefined }));
    syncTotals(nextItems);
  };

  const openItemEditor = (item: DraftItem) => {
    setEditingItem({
      key: item.key,
      quantity: Number(item.quantity || 1),
      unit_price: Number(item.unit_price || 0),
      total_price: Number(item.total_price || 0),
      tax_category_id: item.tax_category_id || '',
      tax_amount: Number(item.tax_amount || 0),
    });
    setIsItemEditorOpen(true);
  };

  const closeItemEditor = () => {
    setIsItemEditorOpen(false);
  };

  const updateEditingItem = (patch: Partial<EditableItemDraft>) => {
    setEditingItem((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      if ('quantity' in patch || 'unit_price' in patch) {
        next.total_price = Number(next.quantity || 0) * Number(next.unit_price || 0);
      }
      if ('quantity' in patch || 'unit_price' in patch || 'tax_category_id' in patch) {
        const taxCategory = taxCategories.find((category) => category.id === next.tax_category_id);
        if (taxCategory) {
          next.tax_amount = Number(next.total_price || 0) * (Number(taxCategory.rate || 0) / 100);
        }
      }
      return next;
    });
  };

  const saveEditingItem = () => {
    if (!editingItem) return;
    const taxCategory = taxCategories.find(
      (category) => category.id === editingItem.tax_category_id,
    );

    updateItem(editingItem.key, {
      quantity: editingItem.quantity,
      unit_price: editingItem.unit_price,
      total_price: editingItem.total_price,
      tax_category_id: taxCategory?.id || null,
      tax_category_code: taxCategory?.code || null,
      tax_category_name: taxCategory?.name || null,
      tax_rate: taxCategory ? Number(taxCategory.rate || 0) : undefined,
      tax_amount: editingItem.tax_amount,
      tax_label: taxCategory?.name || 'VAT',
    });
    closeItemEditor();
  };

  const payload = (): ManualOrderPayload => ({
    ...form,
    address_id: form.address_id?.trim() || undefined,
    invoice_number: form.invoice_number || undefined,
    items: items.map(toPayloadItem),
  });

  const save = async () => {
    const nextPayload = payload();
    const parsed = manualOrderSchema.safeParse(nextPayload);

    if (!parsed.success) {
      setFormErrors(errorsFromZod(parsed.error));
      toastError('Please check the highlighted fields');
      return;
    }

    setFormErrors({});

    try {
      const saved =
        mode === 'create'
          ? await createManualOrder.mutateAsync(nextPayload)
          : await updateManualOrder.mutateAsync(nextPayload);
      toastSuccess(mode === 'create' ? 'Manual order created' : 'Manual order saved');
      router.push(`/manual-orders/${saved.manual_order_code}`);
    } catch (error: unknown) {
      toastError(errorMessage(error, 'Failed to save manual order'));
    }
  };

  const submit = async () => {
    if (!manualOrderCode) return;
    try {
      await submitManualOrder.mutateAsync(manualOrderCode);
      toastSuccess('Manual order submitted');
    } catch (error: unknown) {
      toastError(errorMessage(error, 'Failed to submit manual order'));
    }
  };

  const voidOrder = async () => {
    if (!manualOrderCode) return;
    try {
      await voidManualOrder.mutateAsync(manualOrderCode);
      toastSuccess('Manual order voided');
    } catch (error: unknown) {
      toastError(errorMessage(error, 'Failed to void manual order'));
    }
  };

  const print = async () => {
    if (!manualOrderCode) return;
    await printInvoice({
      orderCode: manualOrderCode,
      endpoint: `/manual-orders/${encodeURIComponent(manualOrderCode)}/invoice.pdf`,
    });
  };

  const quickCreateCustomer = async () => {
    const parsed = offlineManualOrderCustomerSchema.safeParse(offlineCustomer);

    if (!parsed.success) {
      setOfflineCustomerErrors(errorsFromZod(parsed.error));
      toastError('Please check the customer fields');
      return;
    }

    setOfflineCustomerErrors({});

    try {
      const customer = await createOfflineCustomer.mutateAsync(parsed.data);
      applyCustomer(customer);
      setIsQuickCreateOpen(false);
      setOfflineCustomer(blankOfflineCustomer);
      toastSuccess('Offline customer created');
    } catch (error: unknown) {
      toastError(errorMessage(error, 'Failed to create customer'));
    }
  };

  const clearCustomer = () => {
    setForm((current) => ({
      ...current,
      customer_id: '',
      address_id: '',
      customer_tier: 'MEMBER',
      receiver_name: '',
      email: '',
      receiver_phone: '',
      shipping_address: '',
      zip_code: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: 'United Kingdom (UK)',
      postal_code: '',
    }));
    setCustomerQuery('');
  };

  return {
    mode,
    manualOrderCode,
    existing,
    isLoading,
    isSubmitting,
    isVoid,
    isPrintingInvoice,
    form,
    items,
    editingItem,
    isItemEditorOpen,
    formErrors,
    offlineCustomer,
    offlineCustomerErrors,
    taxCategories,
    computedSubtotal,
    computedVatAmount,
    customerQuery,
    productQuery,
    addressQuery,
    customerSuggestions,
    productSuggestions,
    addressSuggestions,
    isCustomerMenuOpen,
    isProductMenuOpen,
    isAddressMenuOpen,
    isQuickCreateOpen,
    createOfflineCustomer,
    setFormValue,
    setFormErrors,
    setOfflineCustomerValue,
    setCustomerQuery,
    setProductQuery,
    setAddressQuery,
    setIsCustomerMenuOpen,
    setIsProductMenuOpen,
    setIsAddressMenuOpen,
    setIsQuickCreateOpen,
    setEditingItem,
    setIsItemEditorOpen,
    applyCustomer,
    applyAddress,
    addProduct,
    removeItem,
    openItemEditor,
    closeItemEditor,
    updateEditingItem,
    saveEditingItem,
    syncTotals,
    recalculateTotals,
    save,
    submit,
    voidOrder,
    print,
    quickCreateCustomer,
    clearCustomer,
  };
}

export type ManualOrderFormController = ReturnType<typeof useManualOrderForm>;
