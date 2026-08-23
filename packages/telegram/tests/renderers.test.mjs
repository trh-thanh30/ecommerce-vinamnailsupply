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

test('keeps large CI workflow notifications within the Telegram text limit', () => {
  const jobs = Array.from({ length: 20 }, (_, jobIndex) => ({
    name: `Production CD / Long workflow job ${jobIndex + 1}`,
    status: jobIndex === 0 ? 'failed' : 'success',
    duration: '1m43s',
    url: `https://github.com/owner/ecommerce-base/actions/runs/1/job/${jobIndex + 1}`,
    steps: Array.from({ length: 15 }, (_, stepIndex) => ({
      name: `Long workflow step ${stepIndex + 1}`,
      status: jobIndex === 0 && stepIndex === 0 ? 'failed' : 'success',
      duration: '10.00s',
    })),
  }));

  const html = renderTelegramHtmlMessage({
    event: 'ci',
    status: 'failed',
    project: 'ecommerce-base',
    environment: 'ci',
    repository: 'owner/ecommerce-base',
    commitMessage: 'A representative CI result with many reusable workflow jobs',
    workflow: 'CI Pipeline',
    jobs,
    totals: {
      passed: 19,
      failed: 1,
      running: 0,
      cancelled: 0,
      skipped: 0,
    },
    runUrl: 'https://github.com/owner/ecommerce-base/actions/runs/1',
  });

  assert.ok(html.length <= 4096, `rendered ${html.length} characters`);
  assert.match(html, /Long workflow job 1/);
  assert.match(html, /Long workflow step 1/);

  const caption = renderTelegramHtmlMessage(
    {
      event: 'ci',
      status: 'failed',
      project: 'ecommerce-base',
      environment: 'ci',
      jobs,
      runUrl: 'https://github.com/owner/ecommerce-base/actions/runs/1',
    },
    1024,
  );
  assert.ok(caption.length <= 1024, `rendered ${caption.length} caption characters`);
});
