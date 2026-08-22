import type { CustomerAddress } from '@/app/features/customers/api/customer.api';

export function formatCustomerAddress(address: CustomerAddress) {
  return [
    address.address_line1,
    address.address_line2,
    address.city,
    address.state,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export function selectPreferredCustomerAddress(addresses?: CustomerAddress[]) {
  if (!addresses?.length) {
    return undefined;
  }

  const defaultAddress = addresses.find((address) => address.is_default);

  if (defaultAddress) {
    return defaultAddress;
  }

  return addresses.reduce<CustomerAddress | undefined>((latest, address) => {
    if (!latest) {
      return address;
    }

    return new Date(address.created_at).getTime() > new Date(latest.created_at).getTime()
      ? address
      : latest;
  }, undefined);
}
