import * as fs from 'fs';
import * as https from 'https';
import * as path from 'path';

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
    if (!(global as any)._cdnWarningLogged) {
      console.warn(
        `⚠️  ASSET_CDN_URL not set, defaulting to: ${cdnUrl}. Use this variable to override for production seeding.`,
      );
      (global as any)._cdnWarningLogged = true;
    }
  }

  return url.replace('https://www.hollywoodnailssupply.co.uk', cdnUrl);
};

export const downloadFile = (url: string, dest: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) {
      // Skip if already downloaded
      return resolve();
    }

    // Ensure directory exists
    const dir = path.dirname(dest);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const file = fs.createWriteStream(dest);
    https
      .get(url, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            resolve();
          });
        } else {
          file.close();
          fs.unlinkSync(dest);
          reject(
            new Error(
              `Server responded with ${response.statusCode}: ${response.statusMessage}`,
            ),
          );
        }
      })
      .on('error', (err) => {
        file.close();
        fs.unlinkSync(dest);
        reject(err);
      });
  });
};
