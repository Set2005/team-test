import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, emptyCart } from '../src/cart.js';
import { saveCart, loadCart } from '../src/saved-cart.js';

const mug = { id: 'mug', name: 'Mug', price: 1200 };
const tea = { id: 'tea', name: 'Tea', price: 650 };
const products = [mug, tea];

function useStorage(descriptor) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...descriptor });
}

beforeEach(() => {
  const saved = new Map();
  useStorage({
    value: {
      getItem: key => saved.get(key) ?? null,
      setItem: (key, value) => { saved.set(key, String(value)); },
    },
  });
});

test('a saved cart reads back with the same items and quantities', () => {
  const cart = addItem(addItem(addItem([], mug), mug), tea);
  saveCart(cart);
  assert.deepEqual(loadCart(products), cart);
});

test('an emptied cart stays empty', () => {
  saveCart(addItem([], mug));
  saveCart(emptyCart());
  assert.deepEqual(loadCart(products), []);
});

test('the cart is empty when nothing was saved', () => {
  assert.deepEqual(loadCart(products), []);
});

test('unreadable saved data gives an empty cart', () => {
  for (const saved of ['', '{not json', 'null', '7', '"mug"', '{}', '[null]', '[{}]']) {
    localStorage.setItem('cart', saved);
    assert.deepEqual(loadCart(products), [], saved);
  }
});

test('lines with an unknown product or an impossible quantity are left out', () => {
  localStorage.setItem('cart', JSON.stringify([
    { id: 'mug', quantity: 2 },
    { id: 'gone', quantity: 1 },
    { id: 'tea', quantity: -1 },
    { id: 'tea', quantity: 1.5 },
    { id: 'tea', quantity: '3' },
  ]));
  assert.deepEqual(loadCart(products), [{ ...mug, quantity: 2 }]);
});

test('a saved cart shows the current price', () => {
  saveCart(addItem([], { ...mug, price: 900 }));
  assert.equal(loadCart(products)[0].price, 1200);
});

test('the cart works when the browser blocks storage', () => {
  useStorage({ get() { throw new Error('blocked'); } });
  saveCart(addItem([], mug));
  assert.deepEqual(loadCart(products), []);
});
