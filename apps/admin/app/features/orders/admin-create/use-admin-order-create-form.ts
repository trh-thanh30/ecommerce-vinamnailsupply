'use client';

import { commonApi, type AddressSuggestion } from '@/app/features/common/api/common.api';
import { customerApi } from '@/app/features/customers/api/customer.api';
import type {
  AdminOrderCustomerSuggestion,
  AdminOrderProductSuggestion,
} from '@/app/features/orders/api/order.api';
import {
  useAdminOrderCustomerSuggestions,
  useAdminOrderProductSuggestions,
  useConfirmAdminOrder,
  useCreateAdminOrder,
} from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useToast } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  ADMIN_ORDER_SUGGESTION_STALE_TIME_MS,
  BLANK_ADMIN_ORDER_CONFIRMATION,
  BLANK_ADMIN_ORDER_FORM,
  BLANK_OFFLINE_CUSTOMER,
} from './constants';
import { confirmAdminOrderSchema, createAdminOrderSchema } from './schema';
import type {
  AdminOrderConfirmationState,
  AdminOrderCreateErrors,
  AdminOrderFormState,
  CreatedAdminOrder,
  DraftItem,
  OfflineCustomerState,
} from './types';
import {
  buildConfirmAdminOrderPayload,
  buildCreateAdminOrderPayload,
  createDraftItemKey,
  errorMessage,
  mapValidationErrors,
} from './utils';

export function useAdminOrderCreateForm() {
  const router = useRouter();
  const toast = useToast();
  const createOrder = useCreateAdminOrder();
  const confirmOrder = useConfirmAdminOrder();
  const [form, setForm] = useState<AdminOrderFormState>(BLANK_ADMIN_ORDER_FORM);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [createdOrder, setCreatedOrder] = useState<CreatedAdminOrder | null>(null);
  const [confirmation, setConfirmation] = useState<AdminOrderConfirmationState>(
    BLANK_ADMIN_ORDER_CONFIRMATION,
  );
  const [customerQuery, setCustomerQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [isCustomerMenuOpen, setIsCustomerMenuOpen] = useState(false);
  const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);
  const [isAddressMenuOpen, setIsAddressMenuOpen] = useState(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [offlineCustomer, setOfflineCustomer] = useState(BLANK_OFFLINE_CUSTOMER);
  const [errors, setErrors] = useState<AdminOrderCreateErrors>({});
  const debouncedCustomerQuery = useDebounce(customerQuery, 250);
  const debouncedProductQuery = useDebounce(productQuery, 250);
  const debouncedAddressQuery = useDebounce(addressQuery, 500);
  const customerSuggestions = useAdminOrderCustomerSuggestions(debouncedCustomerQuery);
  const productSuggestions = useAdminOrderProductSuggestions(
    debouncedProductQuery,
    form.customer_id || undefined,
  );
  const addressSuggestions = useQuery({
    queryKey: ['admin-order-address-suggestions', debouncedAddressQuery.trim()],
    queryFn: () => commonApi.searchAddresses(debouncedAddressQuery.trim()),
    enabled: debouncedAddressQuery.trim().length >= 1,
    staleTime: ADMIN_ORDER_SUGGESTION_STALE_TIME_MS,
  });
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0),
    [items],
  );
  const grandTotal = Math.max(0, subtotal - form.discount_amount + form.shipping_fee);

  const setFormValue = <Key extends keyof AdminOrderFormState>(
    key: Key,
    value: AdminOrderFormState[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const applyCustomer = (customer: AdminOrderCustomerSuggestion) => {
    setForm((current) => ({
      ...current,
      customer_id: customer.id,
      address_id: customer.address_id || '',
      receiver_name: customer.name,
      email: customer.email,
      receiver_phone: customer.phone || '',
      shipping_address: customer.address,
      zip_code: customer.postcode,
      address_line1: customer.address_line1 || customer.address,
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      country: customer.country || 'United Kingdom',
      postal_code: customer.postal_code || customer.postcode,
      save_address: false,
    }));
    setCustomerQuery(customer.name);
    setIsCustomerMenuOpen(false);
    setErrors({});
  };

  const applyAddress = (address: AddressSuggestion) => {
    const snapshot = [
      address.address_line1,
      address.address_line2,
      address.city,
      address.state,
      address.country,
    ]
      .filter(Boolean)
      .join(', ');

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
      save_address: true,
    }));
    setAddressQuery(address.display_name);
    setIsAddressMenuOpen(false);
  };

  const addProduct = (product: AdminOrderProductSuggestion) => {
    setItems((current) => [
      ...current,
      {
        ...product,
        key: createDraftItemKey(),
        quantity: 1,
        unit_price: product.unit_price,
      },
    ]);
    setProductQuery('');
    setIsProductMenuOpen(false);
    setErrors((current) => ({ ...current, items: undefined }));
  };

  const updateItem = (key: string, patch: Partial<Pick<DraftItem, 'quantity' | 'unit_price'>>) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const removeItem = (key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  };

  const quickCreateCustomer = async () => {
    try {
      const customer = await customerApi.createOffline(offlineCustomer);
      applyCustomer({
        id: customer.id,
        name: customer.user?.full_name || customer.username,
        email: customer.email,
        phone: customer.phone,
        customer_tier: customer.customer_tier,
        is_offline: true,
        address_id: null,
        address: offlineCustomer.address,
        postcode: offlineCustomer.postcode,
        address_line1: offlineCustomer.address,
        address_line2: null,
        city: '',
        state: null,
        country: 'United Kingdom',
        postal_code: offlineCustomer.postcode,
      });
      setOfflineCustomer(BLANK_OFFLINE_CUSTOMER);
      setIsQuickCreateOpen(false);
      toast.success('Offline customer created');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to create customer'));
    }
  };

  const submit = async () => {
    const payload = buildCreateAdminOrderPayload(form, items);
    const parsed = createAdminOrderSchema.safeParse(payload);

    if (!parsed.success) {
      setErrors(mapValidationErrors(parsed.error.issues));
      toast.error('Please check the highlighted fields');
      return;
    }

    try {
      const order = await createOrder.mutateAsync(payload);
      toast.success('Admin order created');
      setCreatedOrder(order);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to create order'));
    }
  };

  const setConfirmationValue = <Key extends keyof AdminOrderConfirmationState>(
    key: Key,
    value: AdminOrderConfirmationState[Key],
  ) => {
    setConfirmation((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const confirmCreatedOrder = async () => {
    if (!createdOrder) {
      toast.error('Create an order before confirming it');
      return;
    }

    const payload = buildConfirmAdminOrderPayload(confirmation);
    const parsed = confirmAdminOrderSchema.safeParse(payload);

    if (!parsed.success) {
      setErrors(mapValidationErrors(parsed.error.issues));
      toast.error('Please check the confirmation fields');
      return;
    }

    try {
      const order = await confirmOrder.mutateAsync({
        orderCode: createdOrder.order_code,
        payload,
      });
      toast.success('Order confirmed');
      router.push(`/orders/${order.order_code}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to confirm order'));
    }
  };

  const setOfflineCustomerValue = (value: OfflineCustomerState) => {
    setOfflineCustomer(value);
  };

  return {
    form,
    items,
    createdOrder,
    confirmation,
    offlineCustomer,
    errors,
    customerQuery,
    productQuery,
    addressQuery,
    isCustomerMenuOpen,
    isProductMenuOpen,
    isAddressMenuOpen,
    isQuickCreateOpen,
    customerSuggestions,
    productSuggestions,
    addressSuggestions,
    subtotal,
    grandTotal,
    isSubmitting: createOrder.isPending,
    isConfirming: confirmOrder.isPending,
    setFormValue,
    setConfirmationValue,
    setOfflineCustomer: setOfflineCustomerValue,
    setCustomerQuery,
    setProductQuery,
    setAddressQuery,
    setIsCustomerMenuOpen,
    setIsProductMenuOpen,
    setIsAddressMenuOpen,
    setIsQuickCreateOpen,
    applyCustomer,
    applyAddress,
    addProduct,
    updateItem,
    removeItem,
    quickCreateCustomer,
    submit,
    confirmCreatedOrder,
  };
}

export type AdminOrderCreateFormController = ReturnType<typeof useAdminOrderCreateForm>;
