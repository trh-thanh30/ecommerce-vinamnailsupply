import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('storefront healthcheck uses a lightweight liveness route', async () => {
  const [composeFile, routeFile] = await Promise.all([
    readFile(path.join(repositoryRoot, 'docker-compose.deploy.yml'), 'utf8'),
    readFile(path.join(repositoryRoot, 'apps/main/app/health/live/route.ts'), 'utf8'),
  ]);

  const storefrontService = composeFile.slice(
    composeFile.indexOf('  storefront:'),
    composeFile.indexOf('  admin:'),
  );

  assert.match(storefrontService, /http:\/\/127\.0\.0\.1:3000\/health\/live/);
  assert.doesNotMatch(storefrontService, /http:\/\/127\.0\.0\.1:3000\/['"]/);
  assert.match(routeFile, /status:\s*['"]ok['"]/);
  assert.doesNotMatch(routeFile, /\bfetch\s*\(/);
});
