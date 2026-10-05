type ShippingOptionWithServiceId = {
  service: { id: string };
};

export function resolvePreviewShippingServiceId(
  _currentServiceId: string,
  backendSelectedServiceId: string | null,
  shippingOptions: ShippingOptionWithServiceId[] = [],
): string {
  if (
    backendSelectedServiceId &&
    shippingOptions.some((option) => option.service.id === backendSelectedServiceId)
  ) {
    return backendSelectedServiceId;
  }

  return shippingOptions[0]?.service.id ?? '';
}

export function resolveEffectiveShippingServiceId(
  selectedServiceId: string,
  backendSelectedServiceId: string | null | undefined,
  shippingOptions: ShippingOptionWithServiceId[] | undefined,
): string {
  const options = shippingOptions ?? [];
  const hasOption = (serviceId: string | null | undefined) =>
    Boolean(serviceId) && options.some((option) => option.service.id === serviceId);

  if (hasOption(selectedServiceId)) return selectedServiceId;
  if (backendSelectedServiceId && hasOption(backendSelectedServiceId)) {
    return backendSelectedServiceId;
  }
  return options[0]?.service.id ?? '';
}
