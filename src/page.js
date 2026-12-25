import { addItem, removeItem, emptyCart, itemCount, lineTotal, total, discount, money, savingNote, couponNote, deliveryNote } from './cart.js';
import { saveCart, loadCart, saveCoupon, loadCoupon } from './saved-cart.js';

const products = [
  { id: 'mug', name: 'Mug', price: 1200 },
  { id: 'tea', name: 'Tea', price: 650 },
];
let cart = loadCart(products);
const coupon = document.querySelector('#coupon');
coupon.value = loadCoupon();

function row(text, label, onClick) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => { onClick(); draw(); };
  li.append(text, button);
  return li;
}

function draw() {
  document.querySelector('#products').replaceChildren(...products.map(p =>
    row(`${p.name} ${money(p.price)}`, 'Add', () => { cart = addItem(cart, p); })));
  const count = itemCount(cart);
  document.querySelector('#cart-heading').textContent = count ? `Cart (${count})` : 'Cart';
  document.querySelector('#cart').replaceChildren(...cart.map(item =>
    row(`${item.name} × ${item.quantity} ${money(lineTotal(item))}`, 'Remove', () => { cart = removeItem(cart, item.id); })));
  if (cart.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Your cart is empty.';
    document.querySelector('#cart').append(li);
  }
  document.querySelector('#empty-cart').hidden = cart.length === 0;
  document.querySelector('#delivery').textContent = deliveryNote(cart, coupon.value);
  document.querySelector('#total-line').hidden = cart.length === 0;
  document.querySelector('#total').textContent = money(total(cart) - discount(cart, coupon.value));
  const saving = document.querySelector('#saving');
  saving.textContent = savingNote(cart, coupon.value);
  saving.hidden = saving.textContent === '';
  const note = document.querySelector('#coupon-note');
  note.textContent = couponNote(cart, coupon.value);
  note.hidden = note.textContent === '';
  saveCart(cart);
  saveCoupon(coupon.value);
}

document.querySelector('#empty-cart').onclick = () => { cart = emptyCart(); coupon.value = ''; draw(); };
coupon.oninput = draw;
draw();
