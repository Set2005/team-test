export const maxPerProduct = 10;

export function canAdd(cart, product) {
  return !cart.some(item => item.id === product.id && item.quantity >= maxPerProduct);
}

export function addItem(cart, product) {
  if (!canAdd(cart, product)) return cart;
  const found = cart.find(item => item.id === product.id);
  if (found) return cart.map(item => (item === found ? { ...item, quantity: item.quantity + 1 } : item));
  return [...cart, { ...product, quantity: 1 }];
}

export function removeItem(cart, id) {
  return cart
    .map(item => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item))
    .filter(item => item.quantity > 0);
}

export function emptyCart() {
  return [];
}

export function itemCount(cart) {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

// What the cart page says about how many different products are in the cart.
export function productCountNote(cart) {
  if (cart.length === 0) return '';
  return cart.length === 1 ? '1 product' : `${cart.length} products`;
}

export function lineTotal(item) {
  return item.price * item.quantity;
}

export function total(cart) {
  return cart.reduce((sum, item) => sum + lineTotal(item), 0);
}

const coupons = {
  WELCOME10: { percent: 10, minimum: 2000 },
  HALF: { percent: 50, minimum: 5000 },
};

function findCoupon(code) {
  return coupons[code.trim().toUpperCase()];
}

// Money off for a coupon, in whole cents. A cart of exactly the minimum qualifies.
export function discount(cart, code) {
  const coupon = findCoupon(code);
  const sum = total(cart);
  if (!coupon || sum < coupon.minimum) return 0;
  return Math.round(sum * coupon.percent / 100);
}

export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

// What the products list says about a product.
export function productLabel(cart, product) {
  const inCart = cart.find(item => item.id === product.id);
  const label = `${product.name} ${money(product.price)}`;
  return inCart ? `${label} (${inCart.quantity} in cart)` : label;
}

// What the cart page says a coupon saves.
export function savingNote(cart, code) {
  const saved = discount(cart, code);
  return saved > 0 ? `You save ${money(saved)}` : '';
}

// What the cart page says when a coupon takes nothing off.
export function couponNote(cart, code, typing = false) {
  if (code.trim() === '') return '';
  const coupon = findCoupon(code);
  if (!coupon) return typing ? '' : 'We do not know this coupon.';
  const missing = coupon.minimum - total(cart);
  return missing > 0 ? `This coupon needs a cart of ${money(coupon.minimum)} or more. ${money(missing)} more is needed.` : '';
}

const freeDeliveryFrom = 5000;

// What the cart page says about free delivery.
export function deliveryNote(cart, code) {
  if (cart.length === 0) return '';
  const missing = freeDeliveryFrom - (total(cart) - discount(cart, code));
  return missing <= 0 ? 'Free delivery' : `${money(missing)} more for free delivery`;
}
