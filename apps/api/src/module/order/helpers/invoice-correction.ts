import { Prisma, type User } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  appendOrderEditHistory,
  buildOrderEditChanges,
} from './order-edit-metadata';

function isJsonObject(value: unknown): value is Prisma.JsonObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function getInvoiceCorrectionRevision(metadata: unknown) {
  if (!isJsonObject(metadata) || !isJsonObject(metadata.invoiceCorrection)) {
    return null;
  }

  const revisionId = metadata.invoiceCorrection.revisionId;
  return typeof revisionId === 'string' && revisionId.trim()
    ? revisionId
    : null;
}

export function isInvoiceCorrectionRequired(metadata: unknown) {
  const correctionRevision = getInvoiceCorrectionRevision(metadata);
  if (!correctionRevision || !isJsonObject(metadata)) return false;

  const invoiceEmail = isJsonObject(metadata.invoiceEmail)
    ? metadata.invoiceEmail
    : null;

  return !(
    invoiceEmail?.status === 'SENT' &&
    invoiceEmail.revisionId === correctionRevision
  );
}

export function markInvoiceCorrectionRequired(
  metadata: Prisma.JsonValue | Prisma.InputJsonObject | null | undefined,
  input: {
    revisionId: string;
    invoiceNumber: string;
    actor: Pick<User, 'id' | 'email' | 'full_name'>;
    reason: string;
    changedFields: string[];
    requiredAt: Date;
  },
): Prisma.InputJsonObject {
  const currentMetadata = isJsonObject(metadata) ? metadata : {};
  const invoiceEmail = isJsonObject(currentMetadata.invoiceEmail)
    ? currentMetadata.invoiceEmail
    : null;
  let staleInvoiceEmail: Prisma.InputJsonObject | undefined;

  if (invoiceEmail) {
    const previousAttempt = { ...invoiceEmail };
    delete previousAttempt.trackingId;
    staleInvoiceEmail = {
      ...previousAttempt,
      status: 'STALE',
      staleAt: input.requiredAt.toISOString(),
      staleReason: 'ORDER_EDITED_AFTER_INVOICE_ISSUED',
    };
  }

  return {
    ...currentMetadata,
    ...(staleInvoiceEmail ? { invoiceEmail: staleInvoiceEmail } : {}),
    invoiceCorrection: {
      revisionId: input.revisionId,
      invoiceNumber: input.invoiceNumber,
      requiredAt: input.requiredAt.toISOString(),
      requiredBy: {
        userId: input.actor.id,
        displayName: input.actor.full_name?.trim() || input.actor.email,
      },
      reason: input.reason.trim(),
      changedFields: input.changedFields,
    },
  };
}

export function requireInvoiceCorrection(
  metadata: Prisma.JsonValue | Prisma.InputJsonObject | null | undefined,
  input: {
    invoiceNumber: string;
    actor: Pick<User, 'id' | 'email' | 'full_name'>;
    reason: string;
    changedFields: string[];
    requiredAt?: Date;
    revisionId?: string;
  },
) {
  const previousRevision = getInvoiceCorrectionRevision(metadata);
  const wasCorrectionRequired = isInvoiceCorrectionRequired(metadata);
  const revisionId = input.revisionId ?? randomUUID();
  const metadataWithAudit = appendOrderEditHistory(metadata, {
    type: 'INVOICE_CORRECTION',
    actor: input.actor,
    reason: input.reason,
    now: input.requiredAt,
    changes: buildOrderEditChanges(
      {
        invoice_revision: previousRevision,
        correction_required: wasCorrectionRequired,
      },
      {
        invoice_revision: revisionId,
        correction_required: true,
      },
    ),
  });

  return markInvoiceCorrectionRequired(metadataWithAudit, {
    revisionId,
    invoiceNumber: input.invoiceNumber,
    actor: input.actor,
    reason: input.reason,
    changedFields: input.changedFields,
    requiredAt: input.requiredAt ?? new Date(),
  });
}
