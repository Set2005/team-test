import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { money } from '../src/cart.js';

const root = new URL('../', import.meta.url);
let server;
let address;

before(async () => {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(([code]) => { throw new Error(`the server stopped with code ${code}`); }),
  ]);
  address = `http://127.0.0.1:${port}`;
});

after(() => server?.kill());

test('GET /health answers 200 with the text "ok"', async () => {
  const response = await fetch(`${address}/health`);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'ok');
});

test('the shop page and its scripts are served as before', async () => {
  const expected = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/?from=mail': ['index.html', 'text/html; charset=utf-8'],
    '/src/cart.js': ['src/cart.js', 'text/javascript'],
    '/src/products.js': ['src/products.js', 'text/javascript'],
    '/src/page.js': ['src/page.js', 'text/javascript'],
  };
  for (const [path, [file, type]] of Object.entries(expected)) {
    const response = await fetch(address + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('content-type'), type, path);
    assert.equal(await response.text(), await readFile(new URL(file, root), 'utf8'), path);
  }
});

test('the shop page ends with the opening hours and then this week’s notice, the only one', async () => {
  const html = await (await fetch(address)).text();
  const lines = html.replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/<[^>]+>/g, '\n').split('\n').map(line => line.trim()).filter(Boolean);
  const notice = 'Notice 202612311259: fresh tea has arrived';
  assert.deepEqual(lines.slice(-2), ['Open Monday to Friday, 7:30 to 16:00', notice]);
  assert.deepEqual(lines.filter(line => line.startsWith('Notice')), [notice]);
});

test('an unknown address answers 404', async () => {
  const response = await fetch(`${address}/healthy`);
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Not found');
});

test('GET /products answers a JSON list of id, name and price in whole cents', async () => {
  const response = await fetch(`${address}/products`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json');
  const list = await response.json();
  assert.ok(Array.isArray(list) && list.length > 0);
  for (const product of list) {
    assert.deepEqual(Object.keys(product), ['id', 'name', 'price']);
    assert.equal(typeof product.id, 'string');
    assert.equal(typeof product.name, 'string');
    assert.ok(Number.isInteger(product.price), product.id);
  }
});

test('GET /products lists the products the page shows, in the same order', async () => {
  const element = () => ({
    value: '', children: [],
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
  });
  const elements = {};
  globalThis.window = globalThis;
  globalThis.document = { querySelector: selector => (elements[selector] ??= element()), createElement: element };
  await import('../src/page.js');
  const shown = elements['#products'].children.map(row => row.children[0]);
  const list = await (await fetch(`${address}/products`)).json();
  assert.equal(shown.length, list.length);
  list.forEach(({ name, price }, i) => assert.ok(shown[i].startsWith(`${name} ${money(price)}`), shown[i]));
});
