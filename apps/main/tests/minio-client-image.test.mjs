import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const minioServerImage =
  'cgr.dev/chainguard/minio@sha256:6a1d0b45c8669726bba580ced0bfa4cb9fdeed1ed636dfabd81d1577beb6937b';
const minioClientImage =
  'cgr.dev/chainguard/minio-client@sha256:fdb40d819ca51969c86fa76f45a67bb841759daf85d4c6ce9aa86d27f6e47ae9';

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
    assert.doesNotMatch(composeFile, /image: quay\.io\/minio\//);
  }
});
