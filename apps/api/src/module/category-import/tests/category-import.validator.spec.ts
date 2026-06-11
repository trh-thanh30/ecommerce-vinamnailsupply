import { CategoryImportValidator } from '../category-import.validator';

describe('CategoryImportValidator', () => {
  it('marks missing names as errors and existing categories as warnings', async () => {
    const prisma = {
      findExistingCategories: jest
        .fn()
        .mockResolvedValue([
          { id: 'category-1', name: 'Gel Polish', slug: 'gel-polish' },
        ]),
    } as any;
    const validator = new CategoryImportValidator(prisma);

    const result = await validator.validate([
      {
        key: 'gel-polish',
        row_number: 2,
        selected: true,
        status: 'valid',
        category: { name: 'Gel Polish' },
        errors: [],
        warnings: [],
      },
      {
        key: 'missing',
        row_number: 3,
        selected: true,
        status: 'valid',
        category: { name: '' },
        errors: [],
        warnings: [],
      },
    ]);

    expect(result[0].status).toBe('warning');
    expect(result[0].warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'existing_category' }),
      ]),
    );
    expect(result[1].status).toBe('error');
    expect(result[1].selected).toBe(false);
  });
});
