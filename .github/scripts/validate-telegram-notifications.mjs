import console from 'node:console';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const workflowPaths = ['.github/workflows/ci.yml', '.github/workflows/cd-production.yml'];
const telegramActionPattern = /uses:\s+\.\/\.github\/actions\/send-telegram-notification/g;
const errors = [];

for (const workflowPath of workflowPaths) {
  const workflow = readFileSync(workflowPath, 'utf8');
  const notificationCalls = workflow.match(telegramActionPattern)?.length ?? 0;

  if (notificationCalls !== 1) {
    errors.push(
      `${workflowPath} must call the Telegram action exactly once; found ${notificationCalls}.`,
    );
  }

  if (/^ {2}notify_start:/m.test(workflow)) {
    errors.push(
      `${workflowPath} must not send a separate start notification; use notify_result only.`,
    );
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Telegram workflow notifications are configured once per workflow.');
}
