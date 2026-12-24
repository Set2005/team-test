import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, removeItem, emptyCart, total, money } from '../src/cart.js';

const mug = { id: 'mug', name: 'Mug', price: 1200 };
const tea = { id: 'tea', name: 'Tea', price: 650 };

test('adding the same product twice raises its quantity', () => {
  assert.equal(addItem(addItem([], mug), mug)[0].quantity, 2);
});

test('removing the last one empties the cart', () => {
  assert.deepEqual(removeItem(addItem([], mug), 'mug'), []);
});

test('the total counts every item', () => {
  assert.equal(money(total(addItem(addItem([], mug), mug))), '$24.00');
});

test('emptying a cart with several items removes them all and the total is $0.00', () => {
  const full = addItem(addItem(addItem([], mug), mug), tea);
  assert.equal(money(total(full)), '$30.50');
  const emptied = emptyCart();
  assert.deepEqual(emptied, []);
  assert.equal(money(total(emptied)), '$0.00');
});
