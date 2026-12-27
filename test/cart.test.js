import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAdd, addItem, removeItem, emptyCart, itemCount, lineTotal, total, discount, money, savingNote, couponNote, deliveryNote } from '../src/cart.js';

const mug = { id: 'mug', name: 'Mug', price: 1200 };
const tea = { id: 'tea', name: 'Tea', price: 650 };

test('adding the same product twice raises its quantity', () => {
  assert.equal(addItem(addItem([], mug), mug)[0].quantity, 2);
});

test('a cart holds at most ten of one product', () => {
  const nine = [{ ...mug, quantity: 9 }];
  assert.equal(canAdd(nine, mug), true);
  const ten = addItem(nine, mug);
  assert.equal(ten[0].quantity, 10);
  assert.equal(canAdd(ten, mug), false);
  assert.deepEqual(addItem(ten, mug), ten);
  assert.equal(canAdd(ten, tea), true);
  assert.equal(canAdd(removeItem(ten, 'mug'), mug), true);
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

test('the coupon note says when we do not have the code', () => {
  assert.equal(couponNote([{ ...mug, quantity: 2 }], 'NOPE'), 'We do not know this coupon.');
  assert.equal(couponNote([], 'NOPE'), 'We do not know this coupon.');
});

test('the coupon note says how much the cart has to come to and how much is missing', () => {
  assert.equal(couponNote([{ ...mug, quantity: 1 }], 'WELCOME10'), 'This coupon needs a cart of $20.00 or more. $8.00 more is needed.');
  assert.equal(couponNote([{ ...mug, quantity: 1 }], ' welcome10 '), 'This coupon needs a cart of $20.00 or more. $8.00 more is needed.');
  assert.equal(couponNote([{ ...mug, quantity: 2 }], 'HALF'), 'This coupon needs a cart of $50.00 or more. $26.00 more is needed.');
  assert.equal(couponNote([], 'WELCOME10'), 'This coupon needs a cart of $20.00 or more. $20.00 more is needed.');
});

test('at exactly the needed amount the coupon counts and nothing is missing, one cent below it does not', () => {
  const costing = price => [{ id: 'pen', name: 'Pen', price, quantity: 1 }];
  assert.equal(couponNote(costing(2000), 'WELCOME10'), '');
  assert.equal(discount(costing(2000), 'WELCOME10'), 200);
  assert.equal(couponNote(costing(1999), 'WELCOME10'), 'This coupon needs a cart of $20.00 or more. $0.01 more is needed.');
  assert.equal(discount(costing(1999), 'WELCOME10'), 0);
});

test('there is no coupon note when the field is empty or the coupon counts', () => {
  const cart = [{ ...mug, quantity: 2 }, { ...tea, quantity: 4 }];
  assert.equal(couponNote(cart, ''), '');
  assert.equal(couponNote(cart, '  '), '');
  assert.equal(couponNote([], ''), '');
  assert.equal(couponNote(cart, 'WELCOME10'), '');
  assert.equal(couponNote(cart, 'HALF'), '');
});
