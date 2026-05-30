import ExcelJS from 'exceljs';
import { ProductImportExcelParser } from '../parsers/product-import-excel.parser';

async function workbookBuffer(build: (workbook: ExcelJS.Workbook) => void) {
  const workbook = new ExcelJS.Workbook();
  build(workbook);
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

describe('ProductImportExcelParser', () => {
  const parser = new ProductImportExcelParser();

  it('returns empty headers and rows for an empty workbook', async () => {
    const buffer = await workbookBuffer(() => undefined);

    await expect(parser.parse(buffer)).resolves.toEqual({
      headers: [],
      rows: [],
    });
  });

  it('normalizes headers, skips empty rows, and reads supported cell values', async () => {
    const buffer = await workbookBuffer((workbook) => {
      const sheet = workbook.addWorksheet('Products');
      sheet.addRow([
        'Product Name',
        'SKU',
        'Launch Date',
        'Rich Text',
        'Formula',
        'Link',
      ]);
      sheet.addRow([
        'Gel Polish',
        'SKU-1',
        new Date('2026-01-02T03:04:05.000Z'),
        { richText: [{ text: 'Rich ' }, { text: 'Value' }] },
        { formula: '1+1', result: 2 },
        { text: 'Product Link', hyperlink: 'https://example.test/product' },
      ]);
      sheet.addRow(['', '', '', '', '', '']);
    });

    const result = await parser.parse(buffer);

    expect(result.headers).toEqual([
      'product_name',
      'sku',
      'launch_date',
      'rich_text',
      'formula',
      'link',
    ]);
    expect(result.rows).toEqual([
      {
        row_number: 2,
        values: {
          product_name: 'Gel Polish',
          sku: 'SKU-1',
          launch_date: '2026-01-02T03:04:05.000Z',
          rich_text: 'Rich Value',
          formula: '2',
          link: 'Product Link',
        },
      },
    ]);
  });
});
