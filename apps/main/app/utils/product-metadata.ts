type ProductMetadataSource = {
  tags?: { name?: string | null }[] | null;
  category_name?: string | null;
  brand_name?: string | null;
};

const normalizeMetadataLabel = (label: string) =>
  label.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-GB');

export function getUniqueProductMetadataLabels({
  tags,
  category_name,
  brand_name,
}: ProductMetadataSource): string[] {
  const labels = [...(tags?.map((tag) => tag.name) ?? []), category_name, brand_name];
  const uniqueLabels = new Map<string, string>();

  labels.forEach((label) => {
    if (typeof label !== 'string') return;

    const trimmedLabel = label.trim().replace(/\s+/g, ' ');
    const normalizedLabel = normalizeMetadataLabel(trimmedLabel);

    if (normalizedLabel && !uniqueLabels.has(normalizedLabel)) {
      uniqueLabels.set(normalizedLabel, trimmedLabel);
    }
  });

  return [...uniqueLabels.values()];
}
