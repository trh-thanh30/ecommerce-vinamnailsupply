import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Permission } from './permission.constants';

function controllerFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return controllerFiles(path);
    return entry.name.endsWith('.controller.ts') ? [path] : [];
  });
}

describe('backend permission architecture', () => {
  const files = controllerFiles(join(__dirname, '../../module'));

  function sourceFor(suffix: string): string {
    const file = files.find((candidate) => candidate.endsWith(suffix));
    if (!file) throw new Error(`Controller ${suffix} was not found`);
    return readFileSync(file, 'utf8');
  }

  it('does not use legacy Roles decorators or local RolesGuard instances', () => {
    const violations = files.filter((file) => {
      const source = readFileSync(file, 'utf8');
      return source.includes('@Roles(') || source.includes('RolesGuard');
    });

    expect(violations).toEqual([]);
  });

  it('only references permission keys that exist in the catalogue', () => {
    const knownNames = new Set(Object.keys(Permission));
    const unknownReferences: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/Permission\.([A-Z0-9_]+)/g)) {
        const name = match[1];
        if (name && !knownNames.has(name)) {
          unknownReferences.push(`${file}:${name}`);
        }
      }
    }

    expect(unknownReferences).toEqual([]);
  });

  it('uses method permissions to narrow class-level read permissions', () => {
    const inventory = sourceFor('inventory/inventory.controller.ts');
    expect(inventory).toContain(
      '@RequirePermissions(Permission.INVENTORY_READ)',
    );
    expect(inventory).toContain(
      '@RequirePermissions(Permission.INVENTORY_ADJUST)',
    );

    const settings = sourceFor('settings/settings.controller.ts');
    expect(settings).toContain('@RequirePermissions(Permission.SETTINGS_READ)');
    expect(settings).toContain(
      '@RequirePermissions(Permission.SETTINGS_UPDATE)',
    );

    const shipping = sourceFor('shipping-fee/shipping-fee.controller.ts');
    expect(shipping).toContain(
      '@RequirePermissions(Permission.SHIPPING_SETTINGS_READ)',
    );
    expect(shipping).toContain(
      '@RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)',
    );
  });
});
