jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { MODULE_METADATA } from '@nestjs/common/constants';
import {
  ProductImportCoreModule,
  ProductImportModule,
} from '../product-import.module';
import { ProductImportController } from '../product-import.controller';
import { ProductImportProcessor } from '../product-import.processor';

function moduleMetadata<T>(target: unknown, key: string): T[] {
  return Reflect.getMetadata(key, target) ?? [];
}

describe('ProductImportModule wiring', () => {
  it('keeps the HTTP module free of queue processors', () => {
    expect(
      moduleMetadata(ProductImportModule, MODULE_METADATA.CONTROLLERS),
    ).toContain(ProductImportController);
    expect(
      moduleMetadata(ProductImportModule, MODULE_METADATA.PROVIDERS),
    ).not.toContain(ProductImportProcessor);
    expect(
      moduleMetadata(ProductImportModule, MODULE_METADATA.IMPORTS),
    ).toEqual([ProductImportCoreModule]);
  });

  it('keeps shared import providers in the core module without registering the worker', () => {
    expect(
      moduleMetadata(ProductImportCoreModule, MODULE_METADATA.PROVIDERS),
    ).not.toContain(ProductImportProcessor);
  });
});
