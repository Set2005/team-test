import { canAdd, addItem, removeItem, emptyCart, itemCount, productCountNote, lineTotal, total, discount, money, productLabel, savingNote, couponNote, deliveryNote } from './cart.js';
import { saveCart, loadCart, saveCoupon, loadCoupon } from './saved-cart.js';
import { products } from './products.js';

let cart = loadCart(products);
const coupon = document.querySelector('#coupon');
coupon.value = loadCoupon();
let typingCoupon = false;
let emptied = null;

function row(text, label, onClick, disabled = false) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.textContent = label;
  button.disabled = disabled;
  button.onclick = () => { onClick(); draw(); };
  li.append(text, button);
  return li;
}

function drawCouponNote() {
  const note = document.querySelector('#coupon-note');
  note.textContent = couponNote(cart, coupon.value, typingCoupon);
  note.hidden = note.textContent === '';
}

// Draws only the note: a full draw on blur would replace the button being clicked and lose the click.
function finishCoupon() {
  typingCoupon = false;
  drawCouponNote();
}

function draw() {
  if (cart.length > 0) emptied = null;
  document.querySelector('#products').replaceChildren(...products.map(p =>
    row(productLabel(cart, p), 'Add', () => { cart = addItem(cart, p); }, !canAdd(cart, p))));
  const count = itemCount(cart);
  document.querySelector('#cart-heading').textContent = count ? `Cart (${count})` : 'Cart';
  const productCount = document.querySelector('#product-count');
  productCount.textContent = productCountNote(cart);
  productCount.hidden = productCount.textContent === '';
  document.querySelector('#cart').replaceChildren(...cart.map(item =>
    row(`${item.name} × ${item.quantity} ${money(lineTotal(item))}`, 'Remove', () => { cart = removeItem(cart, item.id); })));
  if (cart.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Your cart is empty.';
    document.querySelector('#cart').append(li);
  }
  document.querySelector('#empty-cart').hidden = cart.length === 0;
  document.querySelector('#undo-empty').hidden = emptied === null;
  const emptiedNote = document.querySelector('#emptied-note');
  emptiedNote.textContent = emptied === null ? '' : 'Your cart is empty now. See you soon.';
  emptiedNote.hidden = emptied === null;
  document.querySelector('#delivery').textContent = deliveryNote(cart, coupon.value);
  document.querySelector('#total-line').hidden = cart.length === 0;
  document.querySelector('#total').textContent = money(total(cart) - discount(cart, coupon.value));
  const saving = document.querySelector('#saving');
  saving.textContent = savingNote(cart, coupon.value);
  saving.hidden = saving.textContent === '';
  drawCouponNote();
  saveCart(cart);
  saveCoupon(coupon.value);
}

document.querySelector('#empty-cart').onclick = () => {
  emptied = { cart, code: coupon.value };
  cart = emptyCart();
  coupon.value = '';
  draw();
};
document.querySelector('#undo-empty').onclick = () => {
  cart = emptied.cart;
  coupon.value = emptied.code;
  draw();
};
coupon.oninput = () => { typingCoupon = true; draw(); };
coupon.onblur = finishCoupon;
coupon.onkeydown = event => { if (event.key === 'Enter') finishCoupon(); };
draw();
