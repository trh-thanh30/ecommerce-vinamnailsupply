import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const minioServerImage = 'quay.io/minio/minio:RELEASE.2025-09-07T16-13-09Z';
const minioClientImage = 'quay.io/minio/mc:RELEASE.2025-08-13T08-35-41Z';

test('uses the maintained MinIO registry for the server and initialization client', async () => {
  const composeFiles = await Promise.all(
    ['docker-compose.dev.yml', 'docker-compose.deploy.yml'].map((file) =>
      readFile(path.join(repositoryRoot, file), 'utf8'),
    ),
  );

  for (const composeFile of composeFiles) {
    assert.match(composeFile, new RegExp(`image: ${minioServerImage.replaceAll('.', '\\.')}`));
    assert.match(composeFile, new RegExp(`image: ${minioClientImage.replaceAll('.', '\\.')}`));
    assert.doesNotMatch(composeFile, /image: minio\/minio:/);
    assert.doesNotMatch(composeFile, /image: minio\/mc:/);
  }
});
