import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('customer print invoice action requires a sent current invoice email', async () => {
  const orderDetail = await readFile(
    path.join(appDirectory, 'views', 'profile', 'components', 'OrderDetailView.tsx'),
    'utf8',
  );

  assert.match(orderDetail, /order\.can_download_invoice/);
  assert.doesNotMatch(orderDetail, /order\.metadata\?\.invoiceEmail/);
  assert.match(orderDetail, /\{canPrintInvoice \? \([\s\S]*Print Invoice/);
});

test('invoice print preview carries the invoice filename through a File object', async () => {
  const printHook = await readFile(
    path.join(
      appDirectory,
      '..',
      '..',
      '..',
      'packages',
      'shared',
      'src',
      'hooks',
      'use-print-invoice.ts',
    ),
    'utf8',
  );

  assert.match(printHook, /invoiceNumber\?\.trim\(\) \|\| orderCode/);
  assert.match(printHook, /new File\(\[pdfBlob\], buildInvoiceFilename\(input\)/);
  assert.match(printHook, /URL\.createObjectURL\(pdfFile\)/);
  assert.match(printHook, /frame\.contentWindow\?\.print\(\)/);
});
