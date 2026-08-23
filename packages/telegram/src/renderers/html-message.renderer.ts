import type { CiCdNotificationPayload } from '@/telegram.types.js';
import { renderCiMessage } from '@/templates/ci-message.template.js';
import { renderDeployMessage } from '@/templates/deploy-message.template.js';

const TELEGRAM_TEXT_LIMIT = 4096;
const MAX_COMMIT_MESSAGE_LENGTH = 500;
const MAX_JOB_NAME_LENGTH = 140;
const MAX_STEP_NAME_LENGTH = 140;
const MAX_ACTIONABLE_STEPS_PER_JOB = 5;

function truncate(value: string | undefined, maxLength: number): string | undefined {
  if (!value || value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

function compactPayload(payload: CiCdNotificationPayload): CiCdNotificationPayload {
  return {
    ...payload,
    commitMessage: truncate(payload.commitMessage, MAX_COMMIT_MESSAGE_LENGTH),
    jobs: payload.jobs?.map((job) => ({
      ...job,
      name: truncate(job.name, MAX_JOB_NAME_LENGTH) ?? job.name,
      steps: job.steps
        ?.filter((step) => step.status === 'failed' || step.status === 'cancelled')
        .slice(0, MAX_ACTIONABLE_STEPS_PER_JOB)
        .map((step) => ({
          ...step,
          name: truncate(step.name, MAX_STEP_NAME_LENGTH) ?? step.name,
        })),
    })),
  };
}

function render(payload: CiCdNotificationPayload): string {
  return payload.event === 'deploy' ? renderDeployMessage(payload) : renderCiMessage(payload);
}

export function renderTelegramHtmlMessage(
  payload: CiCdNotificationPayload,
  maxLength = TELEGRAM_TEXT_LIMIT,
): string {
  const fullMessage = render(payload);
  if (fullMessage.length <= maxLength) return fullMessage;

  const compact = compactPayload(payload);
  let compactMessage = render(compact);
  if (compactMessage.length <= maxLength) return compactMessage;

  const jobs = [...(compact.jobs ?? [])];
  while (jobs.length > 0 && compactMessage.length > maxLength) {
    jobs.pop();
    compactMessage = render({ ...compact, jobs });
  }

  if (compactMessage.length <= maxLength) return compactMessage;

  return render({
    ...compact,
    commitMessage: undefined,
    jobs: undefined,
    job: undefined,
  });
}
