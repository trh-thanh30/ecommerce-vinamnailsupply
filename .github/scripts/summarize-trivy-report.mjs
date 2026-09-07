import console from 'node:console';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const FINDING_FIELDS = {
  vulnerabilities: 'Vulnerabilities',
  secrets: 'Secrets',
};

export function getTrivyFindings(report, kind) {
  const findingField = FINDING_FIELDS[kind];
  if (!findingField) {
    throw new Error(`Unsupported Trivy finding kind: ${kind}`);
  }

  if (!report || typeof report !== 'object' || !Array.isArray(report.Results)) {
    throw new Error('Trivy report must contain a Results array.');
  }

  return report.Results.flatMap((result) =>
    Array.isArray(result?.[findingField]) ? result[findingField] : [],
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
  const [kind, reportPath, option] = process.argv.slice(2);
  if (!kind || !reportPath) {
    throw new Error(
      'Usage: node summarize-trivy-report.mjs <vulnerabilities|secrets> <report.json> [--count-only]',
    );
  }

  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (option === '--count-only') {
    console.log(getTrivyFindings(report, kind).length);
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
