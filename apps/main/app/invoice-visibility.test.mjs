import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.dirname(fileURLToPath(import.meta.url));

test('customer print invoice action requires a sent current invoice email', async () => {
  const orderDetail = await readFile(
    path.join(appDirectory, 'views', 'profile', 'components', 'OrderDetailView.tsx'),
    'utf8',
  );

  assert.match(orderDetail, /isInvoiceEmailSentForNumber\(/);
  assert.match(
    orderDetail,
    /isInvoiceEmailSentForNumber\([\s\S]*order\.metadata\?\.invoiceEmail,[\s\S]*order\.invoice_number/,
  );
  assert.match(orderDetail, /\{canPrintInvoice \? \([\s\S]*Print Invoice/);
});
