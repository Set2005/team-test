const cartKey = 'cart';

export function saveCart(cart) {
  try {
    localStorage.setItem(cartKey, JSON.stringify(cart.map(({ id, quantity }) => ({ id, quantity }))));
  } catch {
    // Storage can be full or blocked by the browser; the shop works without it.
  }
}

// Names and prices come from the products on sale, so a saved cart never shows an old price.
export function loadCart(products) {
  try {
    return JSON.parse(localStorage.getItem(cartKey)).flatMap(({ id, quantity }) => {
      const product = products.find(p => p.id === id);
      return product && Number.isInteger(quantity) && quantity > 0 ? [{ ...product, quantity }] : [];
    });
  } catch {
    return [];
  }
}
