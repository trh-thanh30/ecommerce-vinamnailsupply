export interface VatConfigLike {
  vat_enabled?: boolean | null;
  vat_rate?: number | string | null;
  vat_label?: string | null;
  vat_included_label?: string | null;
}

export function normalizeVatRate(rate: number | string | null | undefined) {
  const value = Number(rate);

  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
}

export function calculateIncludedVat(
  grossAmount: number,
  vatRate: number | string | null | undefined,
) {
  const gross = Number(grossAmount);
  const rate = normalizeVatRate(vatRate);

  if (!Number.isFinite(gross) || gross <= 0 || rate <= 0) {
    return 0;
  }

  if (rate === 20) {
    return roundMoney(gross / 6);
  }

  return roundMoney((gross * rate) / (100 + rate));
}

export function calculateAddedVat(netAmount: number, vatRate: number | string | null | undefined) {
  const net = Number(netAmount);
  const rate = normalizeVatRate(vatRate);

  if (!Number.isFinite(net) || net <= 0 || rate <= 0) {
    return 0;
  }

  return roundMoney((net * rate) / 100);
}

export function isVatVisible(config?: VatConfigLike | null) {
  return Boolean(config?.vat_enabled) && normalizeVatRate(config?.vat_rate) > 0;
}

export function getVatLabel(config?: VatConfigLike | null) {
  return config?.vat_label?.trim() || '';
}

export function getVatIncludedLabel(config?: VatConfigLike | null) {
  return config?.vat_included_label?.trim() || 'VAT included';
}

function roundMoney(value: number) {
  return Math.ceil(Math.round(value * 1e9) / 1e7) / 100;
}
