let cdnWarningLogged = false;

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
  const cdnUrl =
    process.env.ASSET_CDN_URL || 'http://localhost:9000/ecommerce-public';

  if (!process.env.ASSET_CDN_URL) {
    // Only log once to avoid noise
    if (!cdnWarningLogged) {
      console.warn(
        `⚠️  ASSET_CDN_URL not set, defaulting to: ${cdnUrl}. Use this variable to override for production seeding.`,
      );
      cdnWarningLogged = true;
    }
  }

  return url.replace('https://www.hollywoodnailssupply.co.uk', cdnUrl);
};
