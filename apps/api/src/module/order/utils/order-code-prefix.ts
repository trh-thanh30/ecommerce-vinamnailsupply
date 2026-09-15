export const ORDER_CODE_PREFIX = {
  STANDARD: 'ORD',
  ADMIN: 'VNT',
  LEGACY_IN_STORE_CASH: 'INV',
} as const;

export type OrderCodePrefix =
  (typeof ORDER_CODE_PREFIX)[keyof typeof ORDER_CODE_PREFIX];

const ORDER_CODE_PREFIXES = Object.values(ORDER_CODE_PREFIX);

export function resolveOrderCodePrefix(
  orderCode: string,
): OrderCodePrefix | null {
  const normalizedCode = orderCode.trim().toUpperCase();

  return (
    ORDER_CODE_PREFIXES.find((prefix) => normalizedCode.startsWith(prefix)) ??
    null
  );
}

export function resolveAdminOrderCodePrefix(): OrderCodePrefix {
  return ORDER_CODE_PREFIX.ADMIN;
}
