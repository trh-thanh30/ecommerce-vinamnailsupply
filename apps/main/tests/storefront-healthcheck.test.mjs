import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('deployment checks the lightweight storefront liveness route once without polling it from Docker', async () => {
  const [composeFile, deployScript, routeFile] = await Promise.all([
    readFile(path.join(repositoryRoot, 'docker-compose.deploy.yml'), 'utf8'),
    readFile(path.join(repositoryRoot, 'scripts/vps-deploy-safe.sh'), 'utf8'),
    readFile(path.join(repositoryRoot, 'apps/main/app/health/live/route.ts'), 'utf8'),
  ]);

  const storefrontService = composeFile.slice(
    composeFile.indexOf('  storefront:'),
    composeFile.indexOf('  admin:'),
  );

  assert.doesNotMatch(storefrontService, /^\s+healthcheck:/m);
  assert.match(
    deployScript,
    /STOREFRONT_HEALTH_URL="\$\{STOREFRONT_HEALTH_URL:-http:\/\/127\.0\.0\.1:3000\/health\/live\}"/,
  );
  assert.match(deployScript, /compose exec -T[\s\S]*storefront[\s\S]*HEALTHCHECK_URL/);
  assert.match(routeFile, /dynamic\s*=\s*['"]force-static['"]/);
  assert.match(routeFile, /status:\s*['"]ok['"]/);
  assert.doesNotMatch(routeFile, /\bfetch\s*\(/);
});
