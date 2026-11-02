type ProductMetadataSource = {
  tags?: { name?: string | null }[] | null;
  category_name?: string | null;
  brand_name?: string | null;
};

export type ProductMetadataKind = 'tag' | 'category' | 'brand';

export type ProductMetadataItem = {
  label: string;
  kind: ProductMetadataKind;
  href: string;
};

const normalizeMetadataLabel = (label: string) =>
  label.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-GB');

export function getUniqueProductMetadataLabels({
  tags,
  category_name,
  brand_name,
}: ProductMetadataSource): string[] {
  return getUniqueProductMetadataItems({ tags, category_name, brand_name }).map(
    ({ label }) => label,
  );
}

export function getUniqueProductMetadataItems({
  tags,
  category_name,
  brand_name,
}: ProductMetadataSource): ProductMetadataItem[] {
  const metadata: Array<{ label?: string | null; kind: ProductMetadataKind }> = [
    ...(tags?.map((tag) => ({ label: tag.name, kind: 'tag' as const })) ?? []),
    { label: category_name, kind: 'category' },
    { label: brand_name, kind: 'brand' },
  ];
  const uniqueItems = new Map<string, ProductMetadataItem>();

  metadata.forEach(({ label, kind }) => {
    if (typeof label !== 'string') return;

    const trimmedLabel = label.trim().replace(/\s+/g, ' ');
    const normalizedLabel = normalizeMetadataLabel(trimmedLabel);

    if (normalizedLabel && !uniqueItems.has(normalizedLabel)) {
      const searchParams = new URLSearchParams({ [kind]: trimmedLabel });
      uniqueItems.set(normalizedLabel, {
        label: trimmedLabel,
        kind,
        href: `/search?${searchParams.toString()}`,
      });
    }
  });

  return [...uniqueItems.values()];
}
