import { addItem, removeItem, total, discount, money } from './cart.js';

const products = [
  { id: 'mug', name: 'Mug', price: 1200 },
  { id: 'tea', name: 'Tea', price: 650 },
];
let cart = [];
const coupon = document.querySelector('#coupon');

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
  document.querySelector('#cart').replaceChildren(...cart.map(item =>
    row(`${item.name} × ${item.quantity}`, 'Remove', () => { cart = removeItem(cart, item.id); })));
  document.querySelector('#total').textContent = money(total(cart) - discount(cart, coupon.value));
}

coupon.oninput = draw;
draw();
