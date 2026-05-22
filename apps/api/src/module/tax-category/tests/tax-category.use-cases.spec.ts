import { ConflictError, NotFoundError } from 'app/common/response';
import { AssertActiveTaxCategoryUseCase } from '../use-cases/assert-active-tax-category.use-case';
import { CreateTaxCategoryUseCase } from '../use-cases/create-tax-category.use-case';
import { GetDefaultTaxCategoryUseCase } from '../use-cases/get-default-tax-category.use-case';
import { GetTaxProductionAuditUseCase } from '../use-cases/get-tax-production-audit.use-case';
import { GetTaxCategoryUseCase } from '../use-cases/get-tax-category.use-case';
import { ListActiveTaxCategoriesUseCase } from '../use-cases/list-active-tax-categories.use-case';
import { ListAllTaxCategoriesUseCase } from '../use-cases/list-all-tax-categories.use-case';
import { UpdateTaxCategoryUseCase } from '../use-cases/update-tax-category.use-case';

function buildRepository() {
  const tx = { tx: true };

  return {
    tx,
    repository: {
      findByCode: jest.fn(),
      create: jest.fn(),
      clearDefault: jest.fn(),
      transaction: jest.fn(
        async (handler: (client: unknown) => Promise<unknown>) => handler(tx),
      ),
      findById: jest.fn(),
      update: jest.fn(),
      findDefaultActive: jest.fn(),
      findFirstActive: jest.fn(),
      findActiveById: jest.fn(),
      listActive: jest.fn(),
      listAll: jest.fn(),
      getProductionAudit: jest.fn(),
    },
  };
}

describe('Tax category use cases', () => {
  describe('CreateTaxCategoryUseCase', () => {
    it('creates a normalized tax category and clears existing default when needed', async () => {
      const { repository, tx } = buildRepository();
      const created = { id: 'tax-1', code: 'STANDARD_VAT' };
      repository.findByCode.mockResolvedValue(null);
      repository.create.mockResolvedValue(created);

      const result = await new CreateTaxCategoryUseCase(
        repository as any,
      ).execute({
        code: ' standard vat ',
        name: ' Standard VAT ',
        description: ' Included VAT ',
        rate: 20,
        is_default: true,
      });

      expect(result).toBe(created);
      expect(repository.findByCode).toHaveBeenCalledWith('STANDARD_VAT');
      expect(repository.clearDefault).toHaveBeenCalledWith(tx);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'STANDARD_VAT',
          name: 'Standard VAT',
          description: 'Included VAT',
          is_active: true,
          is_default: true,
        }),
        tx,
      );
      expect(repository.create.mock.calls[0][0].rate.toString()).toBe('20');
    });

    it('throws conflict when code already exists', async () => {
      const { repository } = buildRepository();
      repository.findByCode.mockResolvedValue({ id: 'existing-tax' });

      await expect(
        new CreateTaxCategoryUseCase(repository as any).execute({
          code: 'standard',
          name: 'Standard VAT',
          rate: 20,
        }),
      ).rejects.toBeInstanceOf(ConflictError);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('UpdateTaxCategoryUseCase', () => {
    it('updates normalized fields and clears default when setting a new default', async () => {
      const { repository, tx } = buildRepository();
      const updated = { id: 'tax-1', code: 'REDUCED_RATE' };
      const getUseCase = {
        execute: jest.fn().mockResolvedValue({ id: 'tax-1' }),
      };
      repository.findByCode.mockResolvedValue(null);
      repository.update.mockResolvedValue(updated);

      const result = await new UpdateTaxCategoryUseCase(
        repository as any,
        getUseCase as any,
      ).execute('tax-1', {
        code: ' reduced rate ',
        name: ' Reduced Rate ',
        description: ' ',
        rate: 5,
        is_active: false,
        is_default: true,
      });

      expect(result).toBe(updated);
      expect(getUseCase.execute).toHaveBeenCalledWith('tax-1');
      expect(repository.findByCode).toHaveBeenCalledWith('REDUCED_RATE');
      expect(repository.clearDefault).toHaveBeenCalledWith(tx);
      expect(repository.update).toHaveBeenCalledWith(
        'tax-1',
        expect.objectContaining({
          code: 'REDUCED_RATE',
          name: 'Reduced Rate',
          description: null,
          is_active: false,
          is_default: true,
        }),
        tx,
      );
      expect(repository.update.mock.calls[0][1].rate.toString()).toBe('5');
    });

    it('does not treat the same tax category code as a conflict', async () => {
      const { repository } = buildRepository();
      const getUseCase = {
        execute: jest.fn().mockResolvedValue({ id: 'tax-1' }),
      };
      repository.findByCode.mockResolvedValue({ id: 'tax-1' });
      repository.update.mockResolvedValue({ id: 'tax-1' });

      await expect(
        new UpdateTaxCategoryUseCase(
          repository as any,
          getUseCase as any,
        ).execute('tax-1', { code: 'standard' }),
      ).resolves.toEqual({ id: 'tax-1' });
    });

    it('throws conflict when the normalized code belongs to another category', async () => {
      const { repository } = buildRepository();
      const getUseCase = {
        execute: jest.fn().mockResolvedValue({ id: 'tax-1' }),
      };
      repository.findByCode.mockResolvedValue({ id: 'tax-2' });

      await expect(
        new UpdateTaxCategoryUseCase(
          repository as any,
          getUseCase as any,
        ).execute('tax-1', { code: 'standard' }),
      ).rejects.toBeInstanceOf(ConflictError);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('GetTaxCategoryUseCase', () => {
    it('returns a tax category by id', async () => {
      const { repository } = buildRepository();
      const taxCategory = { id: 'tax-1' };
      repository.findById.mockResolvedValue(taxCategory);

      await expect(
        new GetTaxCategoryUseCase(repository as any).execute('tax-1'),
      ).resolves.toBe(taxCategory);
    });

    it('throws not found when tax category does not exist', async () => {
      const { repository } = buildRepository();
      repository.findById.mockResolvedValue(null);

      await expect(
        new GetTaxCategoryUseCase(repository as any).execute('missing-tax'),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('AssertActiveTaxCategoryUseCase', () => {
    it('returns an active tax category', async () => {
      const { repository } = buildRepository();
      const taxCategory = { id: 'tax-1', is_active: true };
      repository.findActiveById.mockResolvedValue(taxCategory);

      await expect(
        new AssertActiveTaxCategoryUseCase(repository as any).execute('tax-1'),
      ).resolves.toBe(taxCategory);
    });

    it('throws not found when tax category is missing or inactive', async () => {
      const { repository } = buildRepository();
      repository.findActiveById.mockResolvedValue(null);

      await expect(
        new AssertActiveTaxCategoryUseCase(repository as any).execute('tax-1'),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('GetDefaultTaxCategoryUseCase', () => {
    it('returns the active default tax category first', async () => {
      const { repository } = buildRepository();
      const defaultCategory = { id: 'default-tax' };
      repository.findDefaultActive.mockResolvedValue(defaultCategory);

      await expect(
        new GetDefaultTaxCategoryUseCase(repository as any).execute(),
      ).resolves.toBe(defaultCategory);
      expect(repository.findFirstActive).not.toHaveBeenCalled();
    });

    it('falls back to the first active tax category', async () => {
      const { repository } = buildRepository();
      const fallbackCategory = { id: 'fallback-tax' };
      repository.findDefaultActive.mockResolvedValue(null);
      repository.findFirstActive.mockResolvedValue(fallbackCategory);

      await expect(
        new GetDefaultTaxCategoryUseCase(repository as any).execute(),
      ).resolves.toBe(fallbackCategory);
    });

    it('throws not found when no active tax category exists', async () => {
      const { repository } = buildRepository();
      repository.findDefaultActive.mockResolvedValue(null);
      repository.findFirstActive.mockResolvedValue(null);

      await expect(
        new GetDefaultTaxCategoryUseCase(repository as any).execute(),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('List tax category use cases', () => {
    it('delegates active list to the repository', () => {
      const { repository } = buildRepository();
      const categories = [{ id: 'tax-1' }];
      repository.listActive.mockReturnValue(categories);

      expect(
        new ListActiveTaxCategoriesUseCase(repository as any).execute(),
      ).toBe(categories);
    });

    it('delegates admin list to the repository', () => {
      const { repository } = buildRepository();
      const categories = [{ id: 'tax-1' }];
      repository.listAll.mockReturnValue(categories);

      expect(new ListAllTaxCategoriesUseCase(repository as any).execute()).toBe(
        categories,
      );
    });

    it('delegates production audit to the repository', () => {
      const { repository } = buildRepository();
      const audit = {
        active_default_tax_category_count: 1,
        active_tax_category_count: 4,
        active_products_missing_tax_category_count: 0,
        orders_vat_enabled_with_zero_amount_count: 0,
        order_items_positive_rate_with_zero_amount_count: 0,
        ready: true,
      };
      repository.getProductionAudit.mockReturnValue(audit);

      expect(
        new GetTaxProductionAuditUseCase(repository as any).execute(),
      ).toBe(audit);
    });
  });
});
