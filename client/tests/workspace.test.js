import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';

test('Vite entry provides the React mount point', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  expect(html.match(/id="root"/g)).toHaveLength(1);
});
