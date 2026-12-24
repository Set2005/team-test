import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, removeItem, total, discount, money } from '../src/cart.js';

const mug = { id: 'mug', name: 'Mug', price: 1200 };

test('adding the same product twice raises its quantity', () => {
  assert.equal(addItem(addItem([], mug), mug)[0].quantity, 2);
});

test('removing the last one empties the cart', () => {
  assert.deepEqual(removeItem(addItem([], mug), 'mug'), []);
});

test('the total counts every item', () => {
  assert.equal(money(total(addItem(addItem([], mug), mug))), '$24.00');
});

test('a coupon takes its percentage off', () => {
  assert.equal(discount(addItem(addItem([], mug), mug), 'welcome10'), 240);
});

test('a cart of exactly the minimum gets the coupon, one below it does not', () => {
  const cart = [{ ...mug, quantity: 2 }, { id: 'tea', name: 'Tea', price: 650, quantity: 4 }];
  assert.equal(money(total(cart) - discount(cart, 'HALF')), '$25.00');
  assert.equal(discount(removeItem(cart, 'tea'), 'HALF'), 0);
});

test('the discount on an uneven price is whole cents', () => {
  assert.equal(discount([{ id: 'pen', name: 'Pen', price: 2005, quantity: 1 }], 'WELCOME10'), 201);
});
