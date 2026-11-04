import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin edits system homepage sections in a dedicated single-section workspace', async () => {
  const [
    schema,
    storefrontForm,
    sectionsForm,
    workspace,
    sectionEditor,
    settingsView,
    unsavedWarning,
    page,
    api,
    controller,
    revalidationRoute,
  ] = await Promise.all([
    readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'StorefrontSettingForm.tsx',
    ),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'HomepageSectionsSettingForm.tsx',
    ),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'HomepageProductSectionsSection.tsx',
    ),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'HomepageProductSectionEditor.tsx',
    ),
    readRepoFile('apps', 'admin', 'app', 'views', 'settings', 'HomepageSectionsSettingsView.tsx'),
    readRepoFile('apps', 'admin', 'app', 'hooks', 'use-unsaved-changes-guard.ts'),
    readRepoFile(
      'apps',
      'admin',
      'app',
      '(dashboard)',
      'settings',
      'storefront',
      'homepage-sections',
      'page.tsx',
    ),
    readRepoFile('apps', 'admin', 'app', 'features', 'settings', 'api', 'settings.api.ts'),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'controllers',
      'settings.controller.ts',
    ),
    readRepoFile('apps', 'main', 'app', 'api', 'revalidate', 'storefront-setting', 'route.ts'),
  ]);

  assert.match(schema, /homepage_product_sections/);
  assert.match(schema, /\.int\(\)\.min\(1\)\.max\(60\)/);
  assert.doesNotMatch(storefrontForm, /<HomepageProductSectionsSection/);
  assert.doesNotMatch(storefrontForm, /href="\/settings\/storefront\/homepage-sections"/);
  assert.match(sectionsForm, /HomepageProductSectionsSection/);
  assert.match(sectionsForm, /SettingsSaveBar/);
  assert.match(sectionsForm, /useUnsavedChangesGuard/);
  assert.match(workspace, /selectedSectionId/);
  assert.match(workspace, /HomepageProductSectionEditor/);
  assert.match(workspace, /Section order/);
  assert.match(workspace, /role="tablist"/);
  assert.match(workspace, /overflow-x-auto/);
  assert.match(workspace, /shrink-0 snap-start/);
  assert.doesNotMatch(workspace, /sticky top-24/);
  assert.match(workspace, /border-foreground\/50 bg-muted\/50 text-foreground/);
  assert.doesNotMatch(workspace, /bg-foreground text-background/);
  assert.match(workspace, /role="tabpanel"/);
  assert.doesNotMatch(workspace, /lg:grid-cols-\[17rem/);
  assert.match(sectionEditor, /Section name/);
  assert.match(sectionEditor, /Products shown/);
  assert.match(sectionEditor, /Show on homepage/);
  assert.match(sectionEditor, /System section/);
  assert.match(sectionEditor, /Hide instead of delete/);
  assert.match(sectionEditor, /xl:grid-cols-4/);
  assert.match(sectionEditor, /label="Visibility"/);
  assert.match(sectionEditor, /SelectTrigger className="h-10 w-full"/);
  assert.doesNotMatch(sectionEditor, /0\.65fr/);
  assert.doesNotMatch(sectionEditor, /name=.*fallback_strategy/);
  assert.match(sectionEditor, /isCustom && \(\s*<AlertDialog>/);
  assert.match(sectionEditor, /<AlertDialogCancel>Cancel<\/AlertDialogCancel>/);
  assert.match(sectionEditor, /<AlertDialogAction[\s\S]*?onClick=\{\(\) => onRemove\(index\)\}/);
  assert.match(settingsView, /homepage_product_sections: data\.homepage_product_sections/);
  assert.match(unsavedWarning, /UnsavedChangesContext/);
  assert.match(unsavedWarning, /register\(id, \{ isDirty, isSubmitting \}\)/);
  assert.match(page, /HomepageSectionsSettingsView/);
  assert.match(api, /settings\/storefront\/homepage/);
  assert.match(controller, /@Roles\(\[user_role\.ADMIN\]\)/);
  assert.match(revalidationRoute, /revalidateTag\('storefront-setting'\)/);
});
