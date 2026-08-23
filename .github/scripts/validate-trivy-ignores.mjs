import console from 'node:console';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const ignorePath = '.trivyignore.yaml';
const lines = readFileSync(ignorePath, 'utf8').split(/\r?\n/);
const errors = [];
let category = null;
let entry = null;

function finishEntry() {
  if (!entry) return;

  if (!entry.statement) {
    errors.push(`${ignorePath}:${entry.line} ${entry.id} is missing statement.`);
  }
  if (!entry.expiredAt) {
    errors.push(`${ignorePath}:${entry.line} ${entry.id} is missing expired_at.`);
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.expiredAt)) {
    errors.push(
      `${ignorePath}:${entry.line} ${entry.id} has invalid expired_at; expected YYYY-MM-DD.`,
    );
  } else {
    const expiry = new Date(`${entry.expiredAt}T00:00:00.000Z`);
    if (Number.isNaN(expiry.getTime()) || expiry.toISOString().slice(0, 10) !== entry.expiredAt) {
      errors.push(`${ignorePath}:${entry.line} ${entry.id} has an invalid calendar date.`);
    }
  }

  entry = null;
}

for (const [index, rawLine] of lines.entries()) {
  const line = rawLine.replace(/\s+#.*$/, '').trimEnd();
  const categoryMatch = line.match(/^(vulnerabilities|misconfigurations|secrets):/);
  if (categoryMatch) {
    finishEntry();
    category = categoryMatch[1];
    continue;
  }

  const idMatch = line.match(/^\s*-\s+id:\s*["']?([^"'\s]+)["']?\s*$/);
  if (idMatch) {
    finishEntry();
    entry = {
      id: idMatch[1],
      line: index + 1,
      statement: null,
      expiredAt: null,
    };
    if (!category) {
      errors.push(`${ignorePath}:${index + 1} ${entry.id} is outside a supported category.`);
    }
    continue;
  }

  if (!entry) continue;

  const statementMatch = line.match(/^\s+statement:\s*(.+)$/);
  if (statementMatch) {
    entry.statement = statementMatch[1].trim().replace(/^['"]|['"]$/g, '');
  }
  const expiryMatch = line.match(/^\s+expired_at:\s*["']?([^"'\s]+)["']?\s*$/);
  if (expiryMatch) {
    entry.expiredAt = expiryMatch[1];
  }
}

finishEntry();

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Trivy ignore exceptions are documented and time-bound.');
}
