jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

jest.mock('app/config', () => ({
  appConfig: jest.fn(() => ({})),
  bullConfig: jest.fn(() => ({})),
  bullConfigFactory: jest.fn(() => ({ connection: {} })),
  clientConfig: jest.fn(() => ({})),
  databaseConfig: jest.fn(() => ({})),
  emailConfig: jest.fn(() => ({})),
  invoiceConfig: jest.fn(() => ({})),
  jobsConfig: jest.fn(() => ({})),
  jwtConfig: jest.fn(() => ({})),
  rateLimitConfig: jest.fn(() => ({})),
  redisConfig: jest.fn(() => ({})),
  storageConfig: Object.assign(
    jest.fn(() => ({})),
    { KEY: 'storage' },
  ),
  telegramConfig: jest.fn(() => ({})),
  validateEnv: jest.fn((config) => config),
}));

import { MODULE_METADATA } from '@nestjs/common/constants';
import { ProductImportCoreModule } from 'app/module/product-import/product-import.module';
import { ProductImportProcessor } from 'app/module/product-import/product-import.processor';
import { ProductImportWorkerModule } from '../worker.module';

function moduleMetadata<T>(target: unknown, key: string): T[] {
  return Reflect.getMetadata(key, target) ?? [];
}

describe('ProductImportWorkerModule wiring', () => {
  it('registers the product import processor only in the worker context', () => {
    expect(
      moduleMetadata(ProductImportWorkerModule, MODULE_METADATA.PROVIDERS),
    ).toContain(ProductImportProcessor);
    expect(
      moduleMetadata(ProductImportWorkerModule, MODULE_METADATA.IMPORTS),
    ).toContain(ProductImportCoreModule);
  });
});
