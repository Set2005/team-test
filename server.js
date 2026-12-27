import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { products } from './src/products.js';

const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/src/cart.js': ['src/cart.js', 'text/javascript'],
  '/src/saved-cart.js': ['src/saved-cart.js', 'text/javascript'],
  '/src/products.js': ['src/products.js', 'text/javascript'],
  '/src/page.js': ['src/page.js', 'text/javascript'],
};

const port = Number(process.env.PORT) || 4173;
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/health') return res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
  if (path === '/products') {
    const list = products.map(({ id, name, price }) => ({ id, name, price }));
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(list));
  }
  const file = files[path];
  if (!file) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'Content-Type': file[1] }).end(await readFile(new URL(file[0], import.meta.url)));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
