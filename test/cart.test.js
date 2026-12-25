import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, removeItem, emptyCart, itemCount, lineTotal, total, discount, money, savingNote, deliveryNote } from '../src/cart.js';

const mug = { id: 'mug', name: 'Mug', price: 1200 };
const tea = { id: 'tea', name: 'Tea', price: 650 };

test('adding the same product twice raises its quantity', () => {
  assert.equal(addItem(addItem([], mug), mug)[0].quantity, 2);
});

test('removing the last one empties the cart', () => {
  assert.deepEqual(removeItem(addItem([], mug), 'mug'), []);
});

test('the item count adds up quantities and follows adding, removing and emptying', () => {
  assert.equal(itemCount([]), 0);
  const cart = addItem(addItem(addItem([], mug), mug), tea);
  assert.equal(itemCount(cart), 3);
  assert.equal(itemCount(removeItem(cart, 'mug')), 2);
  assert.equal(itemCount(emptyCart()), 0);
});

test('a line costs its price times its quantity, and follows adding and removing', () => {
  const cart = addItem(addItem(addItem([], mug), mug), tea);
  assert.equal(money(lineTotal(cart[0])), '$24.00');
  assert.equal(money(lineTotal(cart[1])), '$6.50');
  assert.equal(money(lineTotal(addItem(cart, mug)[0])), '$36.00');
  assert.equal(money(lineTotal(removeItem(cart, 'mug')[0])), '$12.00');
});

test('the total counts every item', () => {
  assert.equal(money(total(addItem(addItem([], mug), mug))), '$24.00');
});

test('a coupon takes its percentage off', () => {
  assert.equal(discount(addItem(addItem([], mug), mug), 'welcome10'), 240);
});

test('a cart of exactly the minimum gets the coupon, one below it does not', () => {
  const cart = [{ ...mug, quantity: 2 }, { ...tea, quantity: 4 }];
  assert.equal(money(total(cart) - discount(cart, 'HALF')), '$25.00');
  assert.equal(discount(removeItem(cart, 'tea'), 'HALF'), 0);
});

test('the discount on an uneven price is whole cents', () => {
  assert.equal(discount([{ id: 'pen', name: 'Pen', price: 2005, quantity: 1 }], 'WELCOME10'), 201);
});

test('emptying a cart with several items removes them all and the total is $0.00', () => {
  const full = addItem(addItem(addItem([], mug), mug), tea);
  assert.equal(money(total(full)), '$30.50');
  const emptied = emptyCart();
  assert.deepEqual(emptied, []);
  assert.equal(money(total(emptied)), '$0.00');
});

test('the delivery note says what is missing, or that delivery is free', () => {
  assert.equal(deliveryNote([], ''), '');
  assert.equal(deliveryNote([{ ...mug, quantity: 2 }], ''), '$26.00 more for free delivery');
  assert.equal(deliveryNote([{ ...mug, quantity: 5 }], ''), 'Free delivery');
});

test('a cart of exactly $50.00 has free delivery, one below it does not', () => {
  const cart = [{ ...mug, quantity: 2 }, { ...tea, quantity: 4 }];
  assert.equal(deliveryNote(cart, ''), 'Free delivery');
  assert.equal(deliveryNote(removeItem(cart, 'tea'), ''), '$6.50 more for free delivery');
});

test('the delivery note counts the amount to pay after the coupon', () => {
  assert.equal(deliveryNote([{ ...mug, quantity: 5 }], 'HALF'), '$20.00 more for free delivery');
  assert.equal(deliveryNote([{ ...mug, quantity: 5 }], 'WELCOME10'), 'Free delivery');
});

test('the saving note says what the coupon saves and follows the cart and the coupon', () => {
  const cart = addItem(addItem([], mug), mug);
  assert.equal(savingNote(cart, 'WELCOME10'), 'You save $2.40');
  assert.equal(savingNote(addItem(cart, tea), 'WELCOME10'), 'You save $3.05');
  assert.equal(savingNote([{ ...mug, quantity: 5 }], 'HALF'), 'You save $30.00');
});

test('there is no saving note without a coupon that applies', () => {
  const cart = addItem(addItem([], mug), mug);
  assert.equal(savingNote(cart, ''), '');
  assert.equal(savingNote(cart, 'NOPE'), '');
  assert.equal(savingNote(cart, 'HALF'), '');
  assert.equal(savingNote(removeItem(cart, 'mug'), 'WELCOME10'), '');
  assert.equal(savingNote([], 'WELCOME10'), '');
});

test('a product stops being added once the cart is full of it', () => {
  const full = [{ id: 'tea', price: 100, quantity: 30 }];
  assert.deepEqual(addItem(full, { id: 'tea', price: 100 }), full);
});
