import assert from 'node:assert/strict';
import { fileURLToPath, URL } from 'node:url';
import test from 'node:test';

import { parseTelegramJobs } from '../dist/index.js';

test('reads job summaries containing GitHub expressions from a JSON file', () => {
  const jobsJsonFile = fileURLToPath(
    new URL('./fixtures/jobs-with-template.json', import.meta.url),
  );
  const jobs = parseTelegramJobs(undefined, jobsJsonFile);

  assert.equal(jobs?.[0]?.name, 'Production Deployment / Scan Runtime Image - ${{ matrix.name }}');
});
