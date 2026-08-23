import { Prisma, type User } from '@prisma/client';
import type {
  OrderEditChangeType,
  OrderEditFieldChange,
  OrderEditScalarValue,
} from '@repo/shared';
import { randomUUID } from 'node:crypto';

function isJsonObject(value: unknown): value is Prisma.JsonObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function toScalar(value: unknown): OrderEditScalarValue {
  if (value === null || value === undefined) return null;
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  return null;
}

export function buildOrderEditChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Record<string, OrderEditFieldChange> {
  return Object.keys(after).reduce<Record<string, OrderEditFieldChange>>(
    (changes, key) => {
      const previousValue = toScalar(before[key]);
      const nextValue = toScalar(after[key]);

      if (previousValue !== nextValue) {
        changes[key] = { before: previousValue, after: nextValue };
      }

      return changes;
    },
    {},
  );
}

export function appendOrderEditHistory(
  metadata: Prisma.JsonValue | Prisma.InputJsonObject | null | undefined,
  input: {
    type: OrderEditChangeType;
    actor: Pick<User, 'id' | 'email' | 'full_name'>;
    reason: string;
    changes: Record<string, OrderEditFieldChange>;
    now?: Date;
    id?: string;
  },
): Prisma.InputJsonObject {
  const currentMetadata = isJsonObject(metadata) ? metadata : {};
  const currentHistory = Array.isArray(currentMetadata.editHistory)
    ? currentMetadata.editHistory.filter(isJsonObject)
    : [];
  const changes: Prisma.InputJsonObject = Object.fromEntries(
    Object.entries(input.changes).map(([field, change]) => [
      field,
      { before: change.before, after: change.after },
    ]),
  );
  const entry: Prisma.InputJsonObject = {
    id: input.id ?? randomUUID(),
    type: input.type,
    actor: {
      userId: input.actor.id,
      displayName: input.actor.full_name?.trim() || input.actor.email,
    },
    reason: input.reason.trim(),
    changes,
    createdAt: (input.now ?? new Date()).toISOString(),
  };

  return {
    ...currentMetadata,
    editHistory: [...currentHistory, entry],
  };
}
