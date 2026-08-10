type ProductDescriptionSource = {
  description?: string | null;
  short_desc?: string | null;
};

const MEDIA_CONTENT_PATTERN = /<(img|iframe|video|table)\b/i;

export function hasVisibleHtmlContent(value?: string | null) {
  if (!value) return false;

  const text = value
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .trim();

  return text.length > 0 || MEDIA_CONTENT_PATTERN.test(value);
}

export function getProductDescriptionHtml(product?: ProductDescriptionSource | null) {
  if (!product) return '';

  if (hasVisibleHtmlContent(product.description)) {
    return product.description ?? '';
  }

  return product.short_desc ?? '';
}
