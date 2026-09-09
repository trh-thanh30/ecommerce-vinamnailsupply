import console from 'node:console';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const FINDING_FIELDS = {
  vulnerabilities: 'Vulnerabilities',
  secrets: 'Secrets',
};

export function getTrivyFindings(report, kind, { severity } = {}) {
  const findingField = FINDING_FIELDS[kind];
  if (!findingField) {
    throw new Error(`Unsupported Trivy finding kind: ${kind}`);
  }

  if (!report || typeof report !== 'object' || !Array.isArray(report.Results)) {
    throw new Error('Trivy report must contain a Results array.');
  }

  const findings = report.Results.flatMap((result) =>
    Array.isArray(result?.[findingField]) ? result[findingField] : [],
  );

  if (!severity) {
    return findings;
  }

  const normalizedSeverity = severity.toUpperCase();
  return findings.filter(
    (finding) =>
      typeof finding?.Severity === 'string' &&
      finding.Severity.toUpperCase() === normalizedSeverity,
  );
}

export function formatTrivySummary(report, kind) {
  const findings = getTrivyFindings(report, kind);
  const label =
    kind === 'vulnerabilities' ? 'Fixable HIGH/CRITICAL vulnerabilities' : 'HIGH/CRITICAL secrets';
  const lines = [`${label}: ${findings.length}`];

  for (const finding of findings) {
    if (kind === 'vulnerabilities') {
      lines.push(
        `- ${finding.VulnerabilityID ?? 'unknown'}: ${finding.PkgName ?? 'unknown'} ${finding.InstalledVersion ?? 'unknown'} -> ${finding.FixedVersion ?? 'unknown'}`,
      );
    } else {
      lines.push(`- ${finding.RuleID ?? 'unknown'}: ${finding.Title ?? 'Secret detected'}`);
    }
  }

  return lines.join('\n');
}

function runCli() {
  const [kind, reportPath, ...options] = process.argv.slice(2);
  if (!kind || !reportPath) {
    throw new Error(
      'Usage: node summarize-trivy-report.mjs <vulnerabilities|secrets> <report.json> [--severity <level>] [--count-only]',
    );
  }

  const severityOptionIndex = options.indexOf('--severity');
  const severity = severityOptionIndex >= 0 ? options[severityOptionIndex + 1] : undefined;
  if (severityOptionIndex >= 0 && !severity) {
    throw new Error('--severity requires a value.');
  }

  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (options.includes('--count-only')) {
    console.log(getTrivyFindings(report, kind, { severity }).length);
    return;
  }

  console.log(formatTrivySummary(report, kind));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    runCli();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
