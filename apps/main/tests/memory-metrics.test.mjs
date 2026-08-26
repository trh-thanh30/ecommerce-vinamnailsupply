import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('keeps storefront memory telemetry idempotent with native memory headroom', async () => {
  const [composeFile, metricsFile] = await Promise.all([
    readFile(path.join(repositoryRoot, 'docker-compose.deploy.yml'), 'utf8'),
    readFile(path.join(repositoryRoot, 'apps/main/memory-metrics.server.ts'), 'utf8'),
  ]);

  const storefrontService = composeFile.slice(
    composeFile.indexOf('  storefront:'),
    composeFile.indexOf('  admin:'),
  );

  assert.match(storefrontService, /--max-old-space-size=1024/);
  assert.match(storefrontService, /mem_limit:\s*2g/);
  assert.match(metricsFile, /if \(memoryMetricsStarted\) \{\s*return;\s*\}/s);
  assert.match(metricsFile, /memoryMetricsStarted = true/);
});
