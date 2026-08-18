import { Prisma } from '@prisma/client';

export function isInvoiceNumberUniqueViolation(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }

  const target = error.meta?.target;

  return Array.isArray(target)
    ? target.some((field) => field === 'invoice_number')
    : typeof target === 'string' && target.includes('invoice_number');
}
