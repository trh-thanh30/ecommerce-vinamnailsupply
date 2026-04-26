import { CheckoutFormData } from '@/app/schema/billingform.schema';

export function hasText(value?: string) {
  return Boolean(value?.trim());
}

function hasMinText(value: string | undefined, min: number) {
  return (value?.trim().length ?? 0) >= min;
}

function isValidPreviewPhone(value?: string) {
  return /^[0-9+\s-]{10,15}$/.test(value?.trim() ?? '');
}

function isValidPreviewEmail(value?: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value?.trim() ?? '');
}

function isPreviewPostcodeComplete(value?: string) {
  const length = value?.trim().length ?? 0;
  return length >= 4 && length <= 10;
}

export function isPreviewAddressComplete(data: CheckoutFormData) {
  if (data.billing_address_id && !data.ship_to_different) {
    return true;
  }

  if (data.ship_to_different) {
    return (
      isValidPreviewEmail(data.billing_email) &&
      hasMinText(data.shipping_first_name, 2) &&
      hasMinText(data.shipping_last_name, 2) &&
      isValidPreviewPhone(data.shipping_phone) &&
      hasMinText(data.shipping_address_1, 5) &&
      hasMinText(data.shipping_city, 2) &&
      isPreviewPostcodeComplete(data.shipping_postcode) &&
      hasText(data.shipping_country || data.billing_country)
    );
  }

  return (
    isValidPreviewEmail(data.billing_email) &&
    hasMinText(data.billing_first_name, 2) &&
    hasMinText(data.billing_last_name, 2) &&
    isValidPreviewPhone(data.billing_phone) &&
    hasMinText(data.billing_address_1, 5) &&
    hasMinText(data.billing_city, 2) &&
    isPreviewPostcodeComplete(data.billing_postcode) &&
    hasText(data.billing_country)
  );
}

export function buildCheckoutAddressPayload(data: CheckoutFormData) {
  if (data.ship_to_different) {
    return {
      note: data.note,
      email: data.billing_email,
      company: data.shipping_company,
      first_name: data.shipping_first_name,
      last_name: data.shipping_last_name,
      receiver_name: data.shipping_receiver_name,
      phone: data.shipping_phone,
      address_line1: data.shipping_address_1,
      address_line2: data.shipping_address_2,
      city: data.shipping_city,
      state: data.shipping_state,
      country: data.shipping_country || data.billing_country,
      postal_code: data.shipping_postcode,
    };
  }

  return {
    address_id: data.billing_address_id,
    note: data.note,
    email: data.billing_email,
    company: data.billing_company,
    first_name: data.billing_first_name,
    last_name: data.billing_last_name,
    receiver_name: data.billing_receiver_name,
    phone: data.billing_phone,
    address_line1: data.billing_address_1,
    address_line2: data.billing_address_2,
    city: data.billing_city,
    state: data.billing_state,
    country: data.billing_country,
    postal_code: data.billing_postcode,
  };
}

export function buildPreviewAddressPayload(data: CheckoutFormData) {
  const addressPayload = buildCheckoutAddressPayload(data);

  if (addressPayload.address_id) {
    return { address_id: addressPayload.address_id };
  }

  return Object.fromEntries(
    Object.entries(addressPayload).filter(([, value]) =>
      typeof value === 'string' ? hasText(value) : value !== undefined,
    ),
  );
}
