export const decodeHtmlEntities = (str: string) => {
  if (!str) return str;
  return str
    .replace(/&#(\d+);/g, (match, dec) =>
      String.fromCharCode(parseInt(dec, 10)),
    )
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
};

export const replaceCdnUrl = (url: string) => {
  if (!url) return url;
  const cdnUrl = process.env.ASSET_CDN_URL || 'http://localhost:3000/cdn';
  return url.replace('https://www.hollywoodnailssupply.co.uk', cdnUrl);
};
