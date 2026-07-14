import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  normalizeTelegramStatus,
  renderCardSvg,
  renderTelegramHtmlMessage,
} from '../dist/index.js';

test('renders escaped CI HTML message', () => {
  const html = renderTelegramHtmlMessage({
    event: 'ci',
    status: 'success',
    project: 'ecommerce-base',
    environment: 'ci',
    branch: 'main',
    repository: 'owner/ecommerce-base',
    repositoryUrl: 'https://github.com/owner/ecommerce-base',
    commitSha: 'abc123def456',
    commitUrl: 'https://github.com/owner/ecommerce-base/commit/abc123def456',
    commitMessage: 'fix: escape <script>alert("x")</script>',
    author: 'thanh',
    workflow: 'CI Pipeline',
    job: 'API, Storefront, Admin',
    totals: {
      passed: 3,
      failed: 0,
      running: 0,
      cancelled: 0,
      skipped: 0,
    },
    runUrl: 'https://github.com/owner/ecommerce-base/actions/runs/1',
  });

  assert.match(html, /<b>✅ CI\/CD Notification<\/b>/);
  assert.match(html, /escape &lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.match(html, /Totals · ✅ 3 · ❌ 0 · 🚀 0 · ⚠️ 0 · ⏭️ 0/);
});

test('renders styled deploy card SVG', () => {
  const svg = renderCardSvg({
    event: 'deploy',
    status: 'failed',
    project: 'ecommerce-base',
    environment: 'production',
    branch: 'main',
    commitSha: 'abc123def456',
    author: 'thanh',
  });

  assert.match(svg, /Deployment/);
  assert.match(svg, /#fef2f2/);
  assert.match(svg, /ecommerce-base · production/);
});

test('normalizes workflow status values', () => {
  assert.equal(normalizeTelegramStatus('failure'), 'failed');
  assert.equal(normalizeTelegramStatus('started'), 'running');
  assert.equal(normalizeTelegramStatus('skipped'), 'skipped');
  assert.equal(normalizeTelegramStatus('success'), 'success');
});
