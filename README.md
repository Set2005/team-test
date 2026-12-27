# Tiny shop

A one-page shop with a cart. No dependencies.

- Run: `npm start`, then open http://localhost:4173
- Test: `npm test`
- Monitor: `GET /health` answers 200 with `ok`
- Stock tool: `GET /products` answers a JSON list of products, each with `id`, `name` and `price`

Prices are whole cents. `src/cart.js` holds the cart rules; `src/saved-cart.js` keeps the cart and the coupon in the browser; `src/products.js` lists what the shop sells; `src/page.js` draws the page.
