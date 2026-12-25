import { maxPerProduct } from './cart.js';

const cartKey = 'cart';
const couponKey = 'coupon';

function save(key, text) {
  try {
    localStorage.setItem(key, text);
  } catch {
    // Storage can be full or blocked by the browser; the shop works without it.
  }
}

export function saveCart(cart) {
  save(cartKey, JSON.stringify(cart.map(({ id, quantity }) => ({ id, quantity }))));
}

// Names and prices come from the products on sale, so a saved cart never shows an old price.
export function loadCart(products) {
  try {
    return JSON.parse(localStorage.getItem(cartKey)).flatMap(({ id, quantity }) => {
      const product = products.find(p => p.id === id);
      return product && Number.isInteger(quantity) && quantity > 0 ? [{ ...product, quantity: Math.min(quantity, maxPerProduct) }] : [];
    });
  } catch {
    return [];
  }
}

export function saveCoupon(code) {
  save(couponKey, code);
}

export function loadCoupon() {
  try {
    return localStorage.getItem(couponKey) ?? '';
  } catch {
    return '';
  }
}
