// The probe exists only on a temporary loopback listener during this test.
import { test, expect } from 'vitest';
import { createServer as httpServer } from 'node:http';
import { once } from 'node:events';
import { createServer } from 'vite';
import config from '../vite.config.js';
test('Vite forwards API paths, origin, custom header and cookies', async () => {
  const api = httpServer((req, res) => {
    if (req.url !== '/api/v1/test-only') {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Set-Cookie', 'probe=ok; HttpOnly; Path=/; SameSite=Lax');
    res.end(
      JSON.stringify([req.headers.origin, req.headers['x-requested-with'], req.headers.cookie]),
    );
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  let vite;
  try {
    const proxy = { ...config.server.proxy };
    expect(proxy['/api']).toBe('http://127.0.0.1:5000');
    proxy['/api'] = 'http://127.0.0.1:' + api.address().port;
    vite = await createServer({
      configFile: false,
      server: { host: '127.0.0.1', port: 0, proxy, watch: null },
      optimizeDeps: { noDiscovery: true },
    });
    await vite.listen();
    const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
    const response = await fetch(origin + '/api/v1/test-only', {
      method: 'POST',
      headers: { Origin: origin, 'X-Requested-With': 'taskflow', Cookie: 'probe=ok' },
    });
    expect(response.headers.get('set-cookie')).toContain('probe=ok; HttpOnly');
    expect(await response.json()).toEqual([origin, 'taskflow', 'probe=ok']);
  } finally {
    await vite?.close();
    api.close();
  }
}, 15000);
