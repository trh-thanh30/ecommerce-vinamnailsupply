const LEGACY_STORE_HREF_PATTERN =
  /(href\s*=\s*["'])https?:\/\/(?:www\.)?hollywoodnailssupply\.co\.uk/gi;

export function rewriteLegacyStoreLinks(html: string | null | undefined) {
  return (html ?? '').replace(LEGACY_STORE_HREF_PATTERN, '$1');
}
