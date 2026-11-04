'use client';

import {
  customerApi,
  customerKeys,
  type CustomerAddress,
} from '@/app/features/customers/api/customer.api';
import type {
  AdminOrderCustomerSuggestion,
  AdminOrderProductSuggestion,
} from '@/app/features/orders/api/order.api';
import {
  useAdminOrderCustomerSuggestions,
  useAdminOrderProductSuggestions,
  useCalculateAdminOrderShipping,
} from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useToast } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BLANK_ADMIN_ORDER_FORM,
  BLANK_OFFLINE_CUSTOMER,
  getCurrentDateTimeString,
} from '../model/constants';
import { quickCreateCustomerSchema } from '../model/schema';
import { getPriceBookUnitPrice } from '../utils/price-book';
import type {
  AdminOrderEditorErrors,
  AdminOrderFormState,
  AdminOrderPriceBook,
  DraftItem,
  OfflineCustomerErrors,
  OfflineCustomerState,
  ShippingFeeSource,
  ShippingQuoteState,
} from '../model/types';
import {
  buildAdminOrderShippingQuotePayload,
  createDraftItemKey,
  errorMessage,
  getMissingShippingAddressFields,
  mapValidationErrors,
  validationSummary,
} from '../utils/utils';
import { formatCustomerAddress, selectPreferredCustomerAddress } from '../utils/address-utils';

function formatOfflineShippingAddress(customer: {
  shipping_address: string;
  address: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
}) {
  return (
    customer.shipping_address.trim() ||
    [
      customer.address.trim(),
      customer.address_line2.trim(),
      customer.city.trim(),
      customer.state.trim(),
      customer.country.trim(),
    ]
      .filter(Boolean)
      .join(', ')
  );
}

function buildAutoShippingQuoteSignature(form: AdminOrderFormState, items: DraftItem[]) {
  return JSON.stringify({
    customer_id: form.customer_id,
    address_id: form.address_id,
    address_line1: form.address_line1,
    address_line2: form.address_line2,
    city: form.city,
    state: form.state,
    country: form.country,
    postal_code: form.postal_code,
    shipping_address: form.shipping_address,
    items: items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  });
}

function editorSignature({ form, items, priceBook }: Required<AdminOrderEditorInitialState>) {
  return JSON.stringify({
    form,
    priceBook,
    items: items.map((item) => ({
      order_item_id: item.order_item_id,
      product_id: item.product_id,
      variant_id: item.variant_id ?? null,
      quantity: item.quantity,
      unit_price: item.unit_price,
      line_note: item.line_note ?? '',
    })),
  });
}

export type AdminOrderEditorInitialState = {
  form?: AdminOrderFormState;
  items?: DraftItem[];
  priceBook?: AdminOrderPriceBook;
};

export function useAdminOrderEditorState(initialState: AdminOrderEditorInitialState = {}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const calculateShippingQuote = useCalculateAdminOrderShipping();
  const [form, setForm] = useState<AdminOrderFormState>(() =>
    initialState.form
      ? { ...initialState.form }
      : {
          ...BLANK_ADMIN_ORDER_FORM,
          created_at: getCurrentDateTimeString(),
        },
  );
  const [items, setItems] = useState<DraftItem[]>(() => initialState.items ?? []);
  const [priceBook, setPriceBook] = useState<AdminOrderPriceBook>(
    initialState.priceBook ?? 'WHOLESALE',
  );
  const baseline = useRef(structuredClone({ form, items, priceBook }));
  const resetVersion = useRef(0);
  const customerRequestVersion = useRef(0);
  const isDirty = editorSignature({ form, items, priceBook }) !== editorSignature(baseline.current);
  const [shippingQuote, setShippingQuote] = useState<ShippingQuoteState>(null);
  const [shippingFeeSource, setShippingFeeSource] = useState<ShippingFeeSource>(null);
  const [customerQuery, setCustomerQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [isCustomerMenuOpen, setIsCustomerMenuOpen] = useState(false);
  const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [isApplyingCustomer, setIsApplyingCustomer] = useState(false);
  const [offlineCustomer, setOfflineCustomer] = useState(BLANK_OFFLINE_CUSTOMER);
  const [offlineCustomerErrors, setOfflineCustomerErrors] = useState<OfflineCustomerErrors>({});
  const [errors, setErrors] = useState<AdminOrderEditorErrors>({});
  const debouncedCustomerQuery = useDebounce(customerQuery, 250);
  const debouncedProductQuery = useDebounce(productQuery, 250);
  const customerSuggestions = useAdminOrderCustomerSuggestions(debouncedCustomerQuery);
  const productSuggestions = useAdminOrderProductSuggestions(
    debouncedProductQuery,
    form.customer_id || undefined,
  );
  const customerDetail = useQuery({
    queryKey: customerKeys.detail(form.customer_id),
    queryFn: () => customerApi.getById(form.customer_id),
    enabled: Boolean(form.customer_id),
    staleTime: 0,
  });
  const autoAppliedAddressCustomerRef = useRef<string | null>(
    initialState.form?.customer_id || null,
  );
  const autoShippingQuoteSignatureRef = useRef<string | null>(
    buildAutoShippingQuoteSignature(form, items),
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0),
    [items],
  );
  const grandTotal = Math.max(0, subtotal - form.discount_amount + form.shipping_fee);
  const isCustomerHydrating =
    Boolean(form.customer_id) &&
    customerDetail.isFetching &&
    autoAppliedAddressCustomerRef.current !== form.customer_id;

  const setFormValue = <Key extends keyof AdminOrderFormState>(
    key: Key,
    value: AdminOrderFormState[Key],
  ) => {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === 'fulfillment_method' && value === 'PICKUP') {
        next.shipping_fee = 0;
        next.save_address = false;
        if (next.payment_type === 'CASH_ON_DELIVERY') {
          next.payment_type = 'CASH';
        }
      }
      return next;
    });
    if (key === 'fulfillment_method') {
      setShippingQuote(null);
      setShippingFeeSource(null);
    }
    if (key === 'shipping_fee' && shippingFeeSource === 'calculated') {
      setShippingFeeSource('manual');
    }
    if (
      [
        'address_line1',
        'address_line2',
        'city',
        'state',
        'country',
        'postal_code',
        'zip_code',
        'shipping_address',
      ].includes(key)
    ) {
      setShippingQuote(null);
      if (shippingFeeSource === 'calculated') {
        setShippingFeeSource('manual');
      }
    }
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const replaceEditorState = (nextState: Required<AdminOrderEditorInitialState>) => {
    resetVersion.current++;
    customerRequestVersion.current++;
    setForm(structuredClone(nextState.form));
    setItems(structuredClone(nextState.items));
    setPriceBook(nextState.priceBook);
    setShippingQuote(null);
    setShippingFeeSource(null);
    setCustomerQuery(nextState.form.receiver_name);
    setProductQuery('');
    setIsCustomerMenuOpen(false);
    setIsProductMenuOpen(false);
    setIsQuickCreateOpen(false);
    setIsApplyingCustomer(false);
    setOfflineCustomer(BLANK_OFFLINE_CUSTOMER);
    setOfflineCustomerErrors({});
    setErrors({});
    autoAppliedAddressCustomerRef.current = nextState.form.customer_id || null;
    autoShippingQuoteSignatureRef.current = buildAutoShippingQuoteSignature(
      nextState.form,
      nextState.items,
    );
  };

  const discardChanges = () => replaceEditorState(baseline.current);

  const applyCustomerAddress = (address: CustomerAddress, shouldSaveAddress = false) => {
    const snapshot = address.note || formatCustomerAddress(address);

    setForm((current) => ({
      ...current,
      address_id: address.id,
      receiver_name: address.receiver_name || current.receiver_name,
      email: address.email || current.email,
      receiver_phone: address.phone || current.receiver_phone,
      shipping_address: snapshot,
      zip_code: address.postal_code,
      address_line1: address.address_line1,
      address_line2: address.address_line2 || '',
      city: address.city,
      state: address.state || '',
      country: address.country || 'United Kingdom',
      postal_code: address.postal_code,
      save_address: shouldSaveAddress,
    }));
    setShippingQuote(null);
    setShippingFeeSource(null);
    setErrors((current) => ({
      ...current,
      address_id: undefined,
      shipping_address: undefined,
      zip_code: undefined,
      address_line1: undefined,
      city: undefined,
      country: undefined,
      postal_code: undefined,
    }));
  };

  const applyCustomer = async (customer: AdminOrderCustomerSuggestion) => {
    const requestVersion = ++customerRequestVersion.current;
    setCustomerQuery(customer.name);
    setIsCustomerMenuOpen(false);
    setIsApplyingCustomer(true);
    autoAppliedAddressCustomerRef.current = null;

    try {
      const customerDetailData = await queryClient.fetchQuery({
        queryKey: customerKeys.detail(customer.id),
        queryFn: () => customerApi.getById(customer.id),
        staleTime: 0,
      });
      if (customerRequestVersion.current !== requestVersion) return;
      const defaultAddress = selectPreferredCustomerAddress(customerDetailData.addresses);
      const addressSnapshot = defaultAddress
        ? {
            address_id: defaultAddress.id,
            receiver_name: defaultAddress.receiver_name || customer.name,
            email: defaultAddress.email || customer.email,
            receiver_phone: defaultAddress.phone || customer.phone || '',
            shipping_address: defaultAddress.note || formatCustomerAddress(defaultAddress),
            zip_code: defaultAddress.postal_code,
            address_line1: defaultAddress.address_line1,
            address_line2: defaultAddress.address_line2 || '',
            city: defaultAddress.city,
            state: defaultAddress.state || '',
            country: defaultAddress.country || 'United Kingdom',
            postal_code: defaultAddress.postal_code,
            save_address: false,
          }
        : {
            address_id: '',
            receiver_name: customer.name,
            email: customer.email,
            receiver_phone: customer.phone || '',
            shipping_address: '',
            zip_code: '',
            address_line1: '',
            address_line2: '',
            city: '',
            state: '',
            country: 'United Kingdom',
            postal_code: '',
            save_address: false,
          };

      setForm((current) => ({
        ...current,
        customer_id: customer.id,
        ...addressSnapshot,
      }));
      setShippingQuote(null);
      setShippingFeeSource(null);
      autoAppliedAddressCustomerRef.current = customer.id;
      setErrors({});
    } catch (error) {
      if (customerRequestVersion.current !== requestVersion) return;
      setForm((current) => ({
        ...current,
        customer_id: customer.id,
        receiver_name: customer.name,
        email: customer.email,
        receiver_phone: customer.phone || '',
        address_id: '',
        shipping_address: '',
        zip_code: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        country: 'United Kingdom',
        postal_code: '',
        save_address: false,
      }));
      setShippingQuote(null);
      setShippingFeeSource(null);
      setErrors({});
      toast.error(errorMessage(error, 'Failed to load customer details'));
    } finally {
      if (customerRequestVersion.current === requestVersion) setIsApplyingCustomer(false);
    }
  };

  const clearCustomer = () => {
    customerRequestVersion.current++;
    setIsApplyingCustomer(false);
    setForm((current) => ({
      ...current,
      customer_id: '',
      address_id: '',
      receiver_name: '',
      email: '',
      receiver_phone: '',
      shipping_address: '',
      zip_code: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: 'United Kingdom',
      postal_code: '',
      save_address: baseline.current.form.customer_id ? false : baseline.current.form.save_address,
    }));
    setCustomerQuery('');
    setShippingQuote(null);
    setShippingFeeSource(null);
    autoAppliedAddressCustomerRef.current = null;
    setErrors({});
  };

  useEffect(() => {
    const customer = customerDetail.data;

    if (
      !form.customer_id ||
      !customer ||
      autoAppliedAddressCustomerRef.current === form.customer_id
    ) {
      return;
    }

    autoAppliedAddressCustomerRef.current = form.customer_id;

    const defaultAddress = selectPreferredCustomerAddress(customer.addresses);

    if (defaultAddress) {
      applyCustomerAddress(defaultAddress);
    }
  }, [customerDetail.data, form.customer_id]);

  useEffect(() => {
    if (
      form.fulfillment_method !== 'SHIPPING' ||
      !form.customer_id ||
      !items.length ||
      shippingFeeSource === 'manual' ||
      calculateShippingQuote.isPending
    ) {
      return;
    }

    const missingFields = getMissingShippingAddressFields(form).filter(
      (field) => field !== 'Shipping details',
    );

    if (missingFields.length > 0) {
      return;
    }

    const signature = buildAutoShippingQuoteSignature(form, items);

    if (autoShippingQuoteSignatureRef.current === signature) {
      return;
    }

    autoShippingQuoteSignatureRef.current = signature;
    const version = resetVersion.current;

    void calculateShippingQuote
      .mutateAsync(buildAdminOrderShippingQuotePayload(form, items))
      .then((quote) => {
        if (
          resetVersion.current !== version ||
          autoShippingQuoteSignatureRef.current !== signature
        ) {
          return;
        }

        setShippingQuote(quote);
        setShippingFeeSource('calculated');
        setForm((current) =>
          current.fulfillment_method === 'SHIPPING'
            ? { ...current, shipping_fee: quote.shipping_fee }
            : current,
        );
      })
      .catch((error) => {
        if (
          resetVersion.current === version &&
          autoShippingQuoteSignatureRef.current === signature
        ) {
          toast.error(errorMessage(error, 'Failed to calculate shipping'));
        }
      });
  }, [calculateShippingQuote, form, items, shippingFeeSource, toast]);

  const addProduct = (product: AdminOrderProductSuggestion) => {
    const catalogUnitPrice = getPriceBookUnitPrice(product, priceBook);

    setItems((current) => [
      ...current,
      {
        ...product,
        key: createDraftItemKey(),
        quantity: 1,
        unit_price: catalogUnitPrice,
        catalog_unit_price: catalogUnitPrice,
        line_note: '',
      },
    ]);
    setProductQuery('');
    setIsProductMenuOpen(false);
    setShippingQuote(null);
    if (shippingFeeSource === 'calculated') {
      setShippingFeeSource('manual');
    }
    setErrors((current) => ({ ...current, items: undefined }));
  };

  const changePriceBook = (nextPriceBook: AdminOrderPriceBook) => {
    if (nextPriceBook === priceBook) return;

    setPriceBook(nextPriceBook);
    setItems((current) =>
      current.map((item) => {
        const catalogUnitPrice = getPriceBookUnitPrice(item, nextPriceBook);

        return {
          ...item,
          unit_price: catalogUnitPrice,
          catalog_unit_price: catalogUnitPrice,
        };
      }),
    );
    setShippingQuote(null);
    if (shippingFeeSource === 'calculated') {
      setShippingFeeSource(null);
    }
  };

  const addAnotherLine = (key: string) => {
    setItems((current) => {
      const sourceIndex = current.findIndex((item) => item.key === key);
      if (sourceIndex === -1) return current;

      const source = current[sourceIndex];
      if (!source) return current;
      const catalogUnitPrice = getPriceBookUnitPrice(source, priceBook);

      const duplicate: DraftItem = {
        ...source,
        key: createDraftItemKey(),
        quantity: 1,
        unit_price: catalogUnitPrice,
        catalog_unit_price: catalogUnitPrice,
        line_note: '',
      };

      return [...current.slice(0, sourceIndex + 1), duplicate, ...current.slice(sourceIndex + 1)];
    });
    setShippingQuote(null);
    if (shippingFeeSource === 'calculated') {
      setShippingFeeSource('manual');
    }
    setErrors((current) => ({ ...current, items: undefined }));
  };

  const updateItem = (
    key: string,
    patch: Partial<Pick<DraftItem, 'quantity' | 'unit_price' | 'line_note'>>,
  ) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));

    if (patch.quantity !== undefined || patch.unit_price !== undefined) {
      setShippingQuote(null);
      if (shippingFeeSource === 'calculated') {
        setShippingFeeSource('manual');
      }
    }
  };

  const removeItem = (key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
    setShippingQuote(null);
    if (shippingFeeSource === 'calculated') {
      setShippingFeeSource('manual');
    }
  };

  const calculateShipping = async () => {
    const version = resetVersion.current;
    if (!items.length) {
      toast.error('Please add at least one product before calculating shipping');
      return;
    }

    const missingFields = getMissingShippingAddressFields(form).filter(
      (field) => field !== 'Shipping details',
    );

    if (missingFields.length > 0) {
      toast.error(`Complete shipping address first: ${missingFields.join(', ')}`);
      return;
    }

    try {
      const quote = await calculateShippingQuote.mutateAsync(
        buildAdminOrderShippingQuotePayload(form, items),
      );
      if (resetVersion.current !== version) return;

      setShippingQuote(quote);
      setShippingFeeSource('calculated');
      setForm((current) => ({ ...current, shipping_fee: quote.shipping_fee }));
      toast.success('Shipping fee calculated');
    } catch (error) {
      if (resetVersion.current === version)
        toast.error(errorMessage(error, 'Failed to calculate shipping'));
    }
  };

  const quickCreateCustomer = async () => {
    const isPickup = form.fulfillment_method === 'PICKUP';
    const parsed = quickCreateCustomerSchema.safeParse(offlineCustomer);

    if (!parsed.success) {
      setOfflineCustomerErrors(mapValidationErrors(parsed.error.issues) as OfflineCustomerErrors);
      toast.error(validationSummary(parsed.error.issues));
      return;
    }

    try {
      const customerInput = parsed.data;
      const hasCompleteAddress = Boolean(
        customerInput.address?.trim() &&
        customerInput.city?.trim() &&
        customerInput.postcode?.trim() &&
        customerInput.country?.trim(),
      );
      const shippingAddress = hasCompleteAddress
        ? formatOfflineShippingAddress({
            shipping_address: customerInput.shipping_address ?? '',
            address: customerInput.address ?? '',
            address_line2: customerInput.address_line2 ?? '',
            city: customerInput.city ?? '',
            state: customerInput.state ?? '',
            country: customerInput.country ?? '',
          })
        : '';
      const customer = await customerApi.createOffline({
        email: customerInput.email,
        full_name: customerInput.full_name,
        phone: customerInput.phone,
        address: hasCompleteAddress ? customerInput.address : undefined,
        address_line2: customerInput.address_line2 || undefined,
        city: hasCompleteAddress ? customerInput.city : undefined,
        state: customerInput.state || undefined,
        country: hasCompleteAddress ? customerInput.country : undefined,
        postcode: hasCompleteAddress ? customerInput.postcode : undefined,
        shipping_address: hasCompleteAddress ? shippingAddress : undefined,
        customer_tier: customerInput.customer_tier,
      });
      applyCustomer({
        id: customer.id,
        name: customer.user?.full_name || customer.username,
        email: customer.email,
        phone: customer.phone,
        customer_tier: customer.customer_tier,
        is_offline: true,
        address_count: 0,
        default_address_summary: '',
      });
      if (!isPickup && hasCompleteAddress) {
        setForm((current) => ({
          ...current,
          address_id: '',
          shipping_address: shippingAddress,
          zip_code: customerInput.postcode ?? '',
          address_line1: customerInput.address ?? '',
          address_line2: customerInput.address_line2 ?? '',
          city: customerInput.city ?? '',
          state: customerInput.state ?? '',
          country: customerInput.country ?? '',
          postal_code: customerInput.postcode ?? '',
          save_address: true,
        }));
      }
      setOfflineCustomer(BLANK_OFFLINE_CUSTOMER);
      setOfflineCustomerErrors({});
      setIsQuickCreateOpen(false);
      toast.success('Offline customer created');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to create customer'));
    }
  };

  const setOfflineCustomerValue = (value: OfflineCustomerState) => {
    setOfflineCustomer(value);
    setOfflineCustomerErrors({});
  };

  return {
    isDirty,
    discardChanges,
    form,
    items,
    priceBook,
    offlineCustomer,
    offlineCustomerErrors,
    errors,
    customerQuery,
    productQuery,
    isCustomerMenuOpen,
    isProductMenuOpen,
    isQuickCreateOpen,
    isApplyingCustomer,
    customerSuggestions,
    productSuggestions,
    customerDetail,
    isCustomerHydrating,
    subtotal,
    grandTotal,
    isCalculatingShipping: calculateShippingQuote.isPending,
    shippingQuote,
    shippingFeeSource,
    setErrors,
    replaceEditorState,
    setFormValue,
    changePriceBook,
    setOfflineCustomer: setOfflineCustomerValue,
    setCustomerQuery,
    setProductQuery,
    setIsCustomerMenuOpen,
    setIsProductMenuOpen,
    setIsQuickCreateOpen,
    applyCustomer,
    applyCustomerAddress,
    clearCustomer,
    addProduct,
    addAnotherLine,
    updateItem,
    removeItem,
    calculateShipping,
    quickCreateCustomer,
  };
}

export type AdminOrderEditorState = ReturnType<typeof useAdminOrderEditorState>;
