import { test } from 'node:test';
import assert from 'node:assert/strict';

const unknown = 'We do not know this coupon.';
const tooSmall = 'This coupon needs a cart of $20.00 or more. $8.00 more is needed.';
let visits = 0;

function element() {
  return {
    value: '', textContent: '', hidden: false, children: [],
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
  };
}

async function openShop({ mugs = 0, coupon = '' } = {}) {
  const saved = new Map([['cart', JSON.stringify([{ id: 'mug', quantity: mugs }])], ['coupon', coupon]]);
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, text) => saved.set(key, text) };
  const elements = {};
  const find = selector => (elements[selector] ??= element());
  globalThis.document = { querySelector: find, createElement: element };
  await import(`../src/page.js?visit=${++visits}`);
  const field = find('#coupon');
  const button = list => find(list).children[0].children[1];
  return {
    note() {
      const { hidden, textContent } = find('#coupon-note');
      assert.equal(hidden, textContent === '');
      return textContent;
    },
    text: selector => find(selector).textContent,
    hidden: selector => find(selector).hidden,
    change(code) { field.value = code; field.oninput(); },
    leave: () => field.onblur(),
    press: key => field.onkeydown({ key }),
    code: () => field.value,
    products: () => find('#products').children.map(({ children: [text, add] }) => ({ text, add })),
    addButton: () => button('#products'),
    addMug: () => button('#products').onclick(),
    removeMug: () => button('#cart').onclick(),
    empty: () => find('#empty-cart').onclick(),
    undo: () => find('#undo-empty').onclick(),
    canUndo: () => !find('#undo-empty').hidden,
    saved: key => saved.get(key),
  };
}

test('each product shows how many are in the cart, and follows adding, removing and emptying', async () => {
  const shop = await openShop({ mugs: 1 });
  const labels = () => shop.products().slice(0, 2).map(product => product.text);
  assert.deepEqual(labels(), ['Mug $12.00 (1 in cart)', 'Tea $6.50']);
  shop.addMug();
  assert.deepEqual(labels(), ['Mug $12.00 (2 in cart)', 'Tea $6.50']);
  shop.products()[1].add.onclick();
  assert.deepEqual(labels(), ['Mug $12.00 (2 in cart)', 'Tea $6.50 (1 in cart)']);
  shop.removeMug();
  assert.deepEqual(labels(), ['Mug $12.00 (1 in cart)', 'Tea $6.50 (1 in cart)']);
  shop.removeMug();
  assert.deepEqual(labels(), ['Mug $12.00', 'Tea $6.50 (1 in cart)']);
  shop.empty();
  assert.deepEqual(labels(), ['Mug $12.00', 'Tea $6.50']);
});

test('the cart says how many different products it holds, and nothing when it is empty', async () => {
  const shop = await openShop({ mugs: 3 });
  const line = () => (shop.hidden('#product-count') ? null : shop.text('#product-count'));
  assert.equal(line(), '1 product');
  shop.products()[1].add.onclick();
  assert.equal(shop.text('#cart-heading'), 'Cart (4)');
  assert.equal(line(), '2 products');
  shop.removeMug();
  assert.equal(line(), '2 products');
  shop.empty();
  assert.equal(line(), null);
  shop.undo();
  assert.equal(line(), '2 products');
});

test('Undo brings back the products, amounts and coupon of an emptied cart', async () => {
  const shop = await openShop({ mugs: 2, coupon: 'WELCOME10' });
  shop.products()[1].add.onclick();
  assert.equal(shop.canUndo(), false);
  shop.empty();
  assert.equal(shop.canUndo(), true);
  assert.equal(shop.text('#cart-heading'), 'Cart');
  assert.equal(shop.code(), '');
  shop.undo();
  assert.equal(shop.canUndo(), false);
  assert.deepEqual(shop.products().slice(0, 2).map(product => product.text), ['Mug $12.00 (2 in cart)', 'Tea $6.50 (1 in cart)']);
  assert.equal(shop.code(), 'WELCOME10');
  assert.equal(shop.text('#saving'), 'You save $3.05');
  assert.equal(shop.text('#total'), '$27.45');
  assert.equal(shop.saved('cart'), '[{"id":"mug","quantity":2},{"id":"tea","quantity":1}]');
  assert.equal(shop.saved('coupon'), 'WELCOME10');
});

test('emptying the cart says thank you, until something is added again', async () => {
  const shop = await openShop({ mugs: 2 });
  const line = () => (shop.hidden('#emptied-note') ? null : shop.text('#emptied-note'));
  assert.equal(line(), null);
  shop.removeMug();
  shop.removeMug();
  assert.equal(line(), null);
  shop.addMug();
  shop.empty();
  assert.equal(line(), 'Your cart is empty now. See you soon.');
  shop.addMug();
  assert.equal(line(), null);
  shop.removeMug();
  assert.equal(line(), null);
  shop.addMug();
  shop.empty();
  shop.undo();
  assert.equal(line(), null);
});

test('Undo goes away once something is added, and does not come back when that is removed', async () => {
  const shop = await openShop({ mugs: 2 });
  shop.empty();
  shop.addMug();
  assert.equal(shop.canUndo(), false);
  shop.removeMug();
  assert.equal(shop.text('#cart-heading'), 'Cart');
  assert.equal(shop.canUndo(), false);
});

test('typing a valid coupon never calls it unknown, and the amounts follow', async () => {
  const shop = await openShop({ mugs: 2 });
  for (let end = 1; end <= 'WELCOME10'.length; end++) {
    shop.change('WELCOME10'.slice(0, end));
    assert.equal(shop.note(), '');
  }
  assert.equal(shop.text('#total'), '$21.60');
  assert.equal(shop.text('#saving'), 'You save $2.40');
  assert.equal(shop.text('#delivery'), '$28.40 more for free delivery');
});

test('an unknown coupon is named once the visitor leaves the field or presses Enter', async () => {
  const shop = await openShop({ mugs: 2 });
  for (const finish of [shop.leave, () => shop.press('Enter')]) {
    shop.change('NOPE');
    assert.equal(shop.note(), '');
    shop.press('E');
    assert.equal(shop.note(), '');
    finish();
    assert.equal(shop.note(), unknown);
    shop.change('NOPE2');
    assert.equal(shop.note(), '');
    shop.change('NOPE');
    assert.equal(shop.note(), '');
    finish();
    assert.equal(shop.note(), unknown);
  }
});

test('the smallest cart for a coupon is named while typing', async () => {
  const shop = await openShop({ mugs: 1 });
  shop.change('WELCOME1');
  assert.equal(shop.note(), '');
  shop.change('WELCOME10');
  assert.equal(shop.note(), tooSmall);
});

test('what is missing for a coupon follows the cart, and goes at exactly the needed amount', async () => {
  const shop = await openShop({ mugs: 2, coupon: 'HALF' });
  const addTea = () => shop.products()[1].add.onclick();
  assert.equal(shop.note(), 'This coupon needs a cart of $50.00 or more. $26.00 more is needed.');
  for (let i = 0; i < 3; i++) addTea();
  assert.equal(shop.note(), 'This coupon needs a cart of $50.00 or more. $6.50 more is needed.');
  addTea();
  assert.equal(shop.note(), '');
  assert.equal(shop.text('#saving'), 'You save $25.00');
  assert.equal(shop.text('#total'), '$25.00');
});

test('the coupon note follows the cart after the field is left', async () => {
  const shop = await openShop({ mugs: 1 });
  shop.change('NOPE');
  shop.leave();
  shop.addMug();
  assert.equal(shop.note(), unknown);
  shop.removeMug();
  assert.equal(shop.note(), unknown);
  shop.change('WELCOME10');
  shop.leave();
  shop.addMug();
  assert.equal(shop.note(), '');
  shop.removeMug();
  assert.equal(shop.note(), tooSmall);
  shop.empty();
  assert.equal(shop.code(), '');
  assert.equal(shop.note(), '');
});

test('the Add button of a product stops at ten, and works again after removing one', async () => {
  const shop = await openShop({ mugs: 9 });
  const disabled = () => shop.products().slice(0, 2).map(product => product.add.disabled);
  assert.deepEqual(disabled(), [false, false]);
  shop.addMug();
  assert.equal(shop.text('#cart-heading'), 'Cart (10)');
  assert.deepEqual(disabled(), [true, false]);
  shop.removeMug();
  assert.deepEqual(disabled(), [false, false]);
  shop.addMug();
  assert.equal(shop.text('#cart-heading'), 'Cart (10)');
});

test('leaving the field keeps the button that is being clicked', async () => {
  const shop = await openShop({ mugs: 1 });
  shop.change('NOPE');
  const pressed = shop.addButton();
  shop.leave();
  assert.ok(shop.addButton() === pressed);
});

test('a saved coupon counts as finished', async () => {
  assert.equal((await openShop({ mugs: 1, coupon: 'NOPE' })).note(), unknown);
  assert.equal((await openShop({ mugs: 1, coupon: 'WELCOME10' })).note(), tooSmall);
  assert.equal((await openShop({ mugs: 2, coupon: 'WELCOME10' })).note(), '');
  assert.equal((await openShop({ mugs: 1 })).note(), '');
});

test('coffee is sold after tea and can be added to a cart saved before it was', async () => {
  const shop = await openShop({ mugs: 2 });
  assert.equal(shop.text('#cart-heading'), 'Cart (2)');
  assert.equal(shop.text('#total'), '$24.00');
  const [, tea, coffee] = shop.products();
  assert.match(tea.text, /^Tea /);
  assert.equal(coffee.text, 'Coffee $9.00');
  coffee.add.onclick();
  assert.equal(shop.text('#cart-heading'), 'Cart (3)');
  assert.equal(shop.text('#total'), '$33.00');
});
