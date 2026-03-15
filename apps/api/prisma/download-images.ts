import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';

const DOWNLOAD_CONCURRENCY = 10;

const downloadFile = (url: string, dest: string): Promise<void> => {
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

async function main() {
  const dataDir = path.join(__dirname, 'data');
  const publicDir = path.join(__dirname, '..', 'storage', 'public');

  const filesToRead = ['brands.json', 'categories.json', 'products.json'];
  const urlsToDownload = new Set<string>();

  for (const filename of filesToRead) {
    const filePath = path.join(dataDir, filename);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);
    const arr = Array.isArray(data) ? data : [data];

    // Naively extract anything that looks like the hollywood nails URL
    // We can also extract specifically but a regex over JSON strings is simple
    const regex =
      /"https:\/\/www\.hollywoodnailssupply\.co\.uk\/([^"]+\.(png|jpg|jpeg|webp|gif|svg))"/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      urlsToDownload.add(match[0].replace(/"/g, ''));
    }
  }

  const urls = Array.from(urlsToDownload);
  console.log(`Found ${urls.length} unique images to download.`);

  let downloadedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < urls.length; i += DOWNLOAD_CONCURRENCY) {
    const chunk = urls.slice(i, i + DOWNLOAD_CONCURRENCY);
    await Promise.all(
      chunk.map(async (url) => {
        try {
          // url is https://www.hollywoodnailssupply.co.uk/wp-content/uploads/...
          // We want it to be stored at /wp-content/uploads/...
          const urlObj = new URL(url);
          const localPath = path.join(publicDir, urlObj.pathname);
          await downloadFile(url, localPath);
          downloadedCount++;
        } catch (e) {
          failedCount++;
          console.error(
            `Failed to download ${url}:`,
            e instanceof Error ? e.message : e,
          );
        }
      }),
    );
    process.stdout.write(
      `\rDownloaded ${downloadedCount}/${urls.length} (Failed: ${failedCount})`,
    );
  }

  console.log('\n\n✅ Done downloading images!');
}

main().catch(console.error);
