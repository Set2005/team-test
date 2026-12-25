// The most of one product a visitor can put in the cart.
export const mostPerProduct = 10;

export function addItem(cart, product) {
  const found = cart.find(item => item.id === product.id);
  if (found && found.quantity > mostPerProduct) return cart;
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

// Money off for a coupon, in whole cents. A cart of exactly the minimum qualifies.
export function discount(cart, code) {
  const coupon = coupons[code.trim().toUpperCase()];
  const sum = total(cart);
  if (!coupon || sum < coupon.minimum) return 0;
  return Math.round(sum * coupon.percent / 100);
}

export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

// What the cart page says a coupon saves.
export function savingNote(cart, code) {
  const saved = discount(cart, code);
  return saved > 0 ? `You save ${money(saved)}` : '';
}

const freeDeliveryFrom = 5000;

// What the cart page says about free delivery.
export function deliveryNote(cart, code) {
  if (cart.length === 0) return '';
  const missing = freeDeliveryFrom - (total(cart) - discount(cart, code));
  return missing <= 0 ? 'Free delivery' : `${money(missing)} more for free delivery`;
}
