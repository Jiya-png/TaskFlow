import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';

test('server is a private ESM workspace registered at the root', () => {
  const manifest = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
  expect(manifest('../../package.json').workspaces).toContain('server');
  expect(manifest('../package.json')).toMatchObject({
    name: 'server',
    private: true,
    type: 'module',
  });
});
