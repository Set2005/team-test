export function addItem(cart, product) {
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

export function total(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}
