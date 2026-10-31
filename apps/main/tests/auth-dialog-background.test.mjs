import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const appDirectory = path.resolve(testDirectory, '..');

const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('sign-in and sign-up cards use an opaque white background', async () => {
  const [loginView, registerView] = await Promise.all([
    readAppFile('app', 'views', 'auth', 'LoginView.tsx'),
    readAppFile('app', 'views', 'auth', 'RegisterView.tsx'),
  ]);

  for (const source of [loginView, registerView]) {
    assert.match(source, /<Card className="[^"]*\bbg-white\b[^"]*">/);
    assert.doesNotMatch(source, /bg-white\/95/);
    assert.doesNotMatch(source, /backdrop-blur-sm/);
  }
});
