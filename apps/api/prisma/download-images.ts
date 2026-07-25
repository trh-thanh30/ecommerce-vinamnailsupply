import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';

const DOWNLOAD_CONCURRENCY = 10;

function createMinioClient() {
  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error(
      'MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required to import images',
    );
  }

  const protocol = process.env.MINIO_USE_SSL === 'true' ? 'https' : 'http';
  return new S3Client({
    region: process.env.MINIO_REGION || 'us-east-1',
    endpoint: `${protocol}://${process.env.MINIO_ENDPOINT || 'minio'}:${Number(process.env.MINIO_PORT || 9000)}`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: accessKey,
      secretAccessKey: secretKey,
    },
  });
}

async function uploadImageToMinio(
  client: S3Client,
  bucket: string,
  url: string,
) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'ecommerce-image-import/1.0' },
  });
  if (!response.ok) {
    throw new Error(
      `Server responded with ${response.status}: ${response.statusText}`,
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const objectKey = new URL(url).pathname.replace(/^\/+/, '');
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: buffer,
      ContentLength: buffer.length,
      ContentType:
        response.headers.get('content-type')?.split(';')[0] ||
        'application/octet-stream',
    }),
  );
}

async function main() {
  const dataDir = path.join(__dirname, 'data');
  const client = createMinioClient();
  const bucket = process.env.MINIO_BUCKET_PUBLIC || 'ecommerce-public';

  const filesToRead = ['brands.json', 'categories.json', 'products.json'];
  const urlsToDownload = new Set<string>();

  for (const filename of filesToRead) {
    const filePath = path.join(dataDir, filename);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, 'utf-8');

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
          await uploadImageToMinio(client, bucket, url);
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
