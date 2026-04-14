export interface FilterOption {
  label: string;
  value: string;
  colorHex?: string;
}

export const PRICE_OPTIONS: FilterOption[] = [
  { label: 'Under £10', value: 'under-10' },
  { label: '£10 - £20', value: '10-20' },
  { label: 'Over £20', value: 'over-20' },
];

export const BRAND_OPTIONS: FilterOption[] = [
  { label: 'OPI', value: 'opi' },
  { label: 'CND', value: 'cnd' },
  { label: 'Essie', value: 'essie' },
  { label: 'Gelish', value: 'gelish' },
  { label: 'DND', value: 'dnd' },
];
