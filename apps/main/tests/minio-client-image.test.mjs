import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const minioClientImage = 'quay.io/minio/mc:RELEASE.2025-08-13T08-35-41Z';

test('uses the maintained MinIO registry for the bucket initialization client', async () => {
  const composeFiles = await Promise.all(
    ['docker-compose.dev.yml', 'docker-compose.deploy.yml'].map((file) =>
      readFile(path.join(repositoryRoot, file), 'utf8'),
    ),
  );

  for (const composeFile of composeFiles) {
    assert.match(composeFile, new RegExp(`image: ${minioClientImage.replaceAll('.', '\\.')}`));
    assert.doesNotMatch(composeFile, /image: minio\/mc:/);
  }
});
