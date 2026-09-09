import assert from 'node:assert/strict';
import test from 'node:test';

import { formatTrivySummary, getTrivyFindings } from '../summarize-trivy-report.mjs';

test('returns zero findings for a clean Trivy report', () => {
  const report = { Results: [] };

  assert.equal(getTrivyFindings(report, 'vulnerabilities').length, 0);
  assert.equal(getTrivyFindings(report, 'secrets').length, 0);
});

test('collects findings from every Trivy result', () => {
  const report = {
    Results: [
      { Vulnerabilities: [{ VulnerabilityID: 'CVE-1' }] },
      { Vulnerabilities: [{ VulnerabilityID: 'CVE-2' }] },
      {},
    ],
  };

  assert.deepEqual(
    getTrivyFindings(report, 'vulnerabilities').map((finding) => finding.VulnerabilityID),
    ['CVE-1', 'CVE-2'],
  );
});

test('filters findings by severity without hiding them from the full report', () => {
  const report = {
    Results: [
      {
        Vulnerabilities: [
          { VulnerabilityID: 'CVE-HIGH', Severity: 'HIGH' },
          { VulnerabilityID: 'CVE-CRITICAL', Severity: 'CRITICAL' },
        ],
      },
    ],
  };

  assert.equal(getTrivyFindings(report, 'vulnerabilities').length, 2);
  assert.deepEqual(
    getTrivyFindings(report, 'vulnerabilities', { severity: 'critical' }).map(
      (finding) => finding.VulnerabilityID,
    ),
    ['CVE-CRITICAL'],
  );
});

test('formats vulnerability details without shell escaping', () => {
  const report = {
    Results: [
      {
        Vulnerabilities: [
          {
            VulnerabilityID: 'CVE-2026-1',
            PkgName: 'example',
            InstalledVersion: '1.0.0',
            FixedVersion: '1.0.1',
          },
        ],
      },
    ],
  };

  assert.equal(
    formatTrivySummary(report, 'vulnerabilities'),
    'Fixable HIGH/CRITICAL vulnerabilities: 1\n- CVE-2026-1: example 1.0.0 -> 1.0.1',
  );
});

test('formats missing optional secret metadata safely', () => {
  const report = { Results: [{ Secrets: [{}] }] };

  assert.equal(
    formatTrivySummary(report, 'secrets'),
    'HIGH/CRITICAL secrets: 1\n- unknown: Secret detected',
  );
});

test('rejects malformed reports and unsupported finding kinds', () => {
  assert.throws(() => getTrivyFindings({}, 'vulnerabilities'), /Results array/);
  assert.throws(() => getTrivyFindings({ Results: [] }, 'unknown'), /Unsupported/);
});
